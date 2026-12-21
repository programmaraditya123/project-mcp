"""AI chat orchestration with Krutrim streaming, built-in tools, audit logs, and conversation history."""
from __future__ import annotations

from collections.abc import AsyncIterator
import json
from typing import Any

from app.llm.normalizer import format_sse_event, safe_parse_tool_arguments
from app.llm.registry import ModelRegistry
from app.logs.cassandra_logger import CassandraChatLogger
from app.logs.conversation_store import CassandraConversationStore
from app.mcp.registry import MCPToolRegistry
from app.schemas.chat import ChatStreamRequest, ToolExecutionRecord
from app.schemas.logs import summarize_question

MAX_TOOL_ROUNDS = 5
SYSTEM_PROMPT = (
    "You are Project-MCP Assistant powered by Krutrim AI. Use built-in tools when helpful "
    "for exact math, timestamps, or JSON validation, and clearly explain the tool output."
)


class ChatOrchestrator:
    """Coordinates LLM streaming, built-in tools, audit logging, and conversation storage."""

    def __init__(self, models: ModelRegistry, tools: MCPToolRegistry, logger: CassandraChatLogger, conversation_store: CassandraConversationStore | None = None) -> None:
        self._models, self._tools, self._logger = models, tools, logger
        self._conversations = conversation_store

    async def stream_turn(self, req: ChatStreamRequest) -> AsyncIterator[str]:
        """Run streaming chat + built-in tool-calling loop and emit normalized SSE frames."""
        try:
            provider, model = self._models.get_selection(req.provider, req.model)
            adapter = self._models.get_adapter(provider)
        except ValueError as exc:
            yield format_sse_event("error", {"code": "INVALID_MODEL", "message": str(exc)})
            return

        history: list[dict[str, Any]] = [{"role": "system", "content": SYSTEM_PROMPT}, *(m.model_dump(exclude_none=True) for m in req.messages)]
        llm_tools = self._tools.to_llm_tools() if req.enable_tools else []
        tools_used: list[ToolExecutionRecord] = []
        answer_parts: list[str] = []
        question = summarize_question([m.model_dump(exclude_none=True) for m in req.messages])

        for _ in range(MAX_TOOL_ROUNDS):
            round_calls: list[dict[str, Any]] = []
            async for chunk in adapter.stream_chat(model=model, messages=history, tools=llm_tools, max_tokens=req.max_tokens):
                if chunk.kind == "token":
                    answer_parts.append(chunk.delta)
                    yield format_sse_event("token", {"delta": chunk.delta})
                elif chunk.kind == "tool_calls":
                    round_calls = chunk.tool_calls
                elif chunk.kind == "error":
                    yield format_sse_event("error", {"code": chunk.error_code, "message": chunk.error_message})
                    return
                elif chunk.kind == "done":
                    answer = "".join(answer_parts).strip()
                    entry = await self._logger.record_turn(user_id=req.user_id, username=req.username, conversation_id=req.conversation_id, request_id=req.request_id, question=question, answer=answer, provider=provider, model=model, tools_used=tools_used)
                    if self._conversations:
                        await self._conversations.record_turn(user_id=req.user_id, conversation_id=req.conversation_id, question=question, answer=answer, provider=provider, model=model, tools_used=tools_used)
                    yield format_sse_event("done", {"provider": provider, "model": model, "finishReason": chunk.finish_reason, "logId": entry.log_id, "storageBackend": entry.storage_backend})
                    return
            if not round_calls:
                break
            history.append({"role": "assistant", "content": "", "tool_calls": round_calls})
            for call in round_calls:
                name = str((call.get("function") or {}).get("name", ""))
                args = safe_parse_tool_arguments(str((call.get("function") or {}).get("arguments", "")))
                yield format_sse_event("tool_call", {"callId": call["id"], "name": name, "arguments": args})
                record = self._tools.execute_tool(call["id"], name, args)
                tools_used.append(record)
                yield format_sse_event("tool_result", record.model_dump())
                history.append({"role": "tool", "tool_call_id": call["id"], "name": name, "content": json.dumps(record.result)})
        yield format_sse_event("error", {"code": "MAX_TOOL_ROUNDS", "message": "Exceeded maximum tool-calling rounds."})
