"""Chat conversation service coordinating gateway routing, LLM, and Cassandra."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from app.core.cassandra_store import AstraChatStore, ChatStore
from app.core.config import Settings
from app.modules.chat.llm_adapter import BaseLLMAdapter
from app.modules.chat.schemas import ChatMessageRecord, ChatSendRequest, ChatSendResponse
from app.modules.gateway.registry import ToolRegistry
from app.modules.gateway.router import route_message


def utc_now_iso() -> str:
    """Return an ISO-8601 UTC timestamp string."""
    return datetime.now(timezone.utc).isoformat()


def build_title(text: str) -> str:
    """Generate a compact conversation title from the first prompt."""
    clean = " ".join(text.strip().split())
    return f"{clean[:38]}…" if len(clean) > 38 else clean


class ChatService:
    """Orchestrates low-token routing, LLM completion, and Cassandra batch writes."""

    def __init__(
        self,
        settings: Settings,
        store: ChatStore,
        llm: BaseLLMAdapter,
        registry: ToolRegistry,
    ) -> None:
        self._settings = settings
        self._store = store
        self._llm = llm
        self._registry = registry

    async def send_message(self, payload: ChatSendRequest) -> ChatSendResponse:
        conv_id = payload.conversation_id or f"conv-{uuid.uuid4().hex[:12]}"
        now = utc_now_iso()
        decision = route_message(payload.message, payload.attachments, registry=self._registry)

        if decision.skip_llm and decision.tool_invocation:
            tool = decision.tool_invocation
            reply_text = (
                f"Detected tool action: {tool.tool_name} ({tool.tool_id}). "
                f"Skipped the LLM to save ~{decision.estimated_tokens_saved} tokens. "
                f"Required inputs: {', '.join(tool.required_inputs) or 'none'}."
            )
            tokens_used, provider, tool_id = 0, "gateway-router", tool.tool_id
        else:
            history = await self._store.list_messages(payload.user_id, conv_id, limit=self._settings.max_context_messages)
            context = [{"role": str(m["role"]), "content": str(m["content"])} for m in history]
            context.append({"role": "user", "content": payload.message})
            llm_reply = await self._llm.generate(context)
            reply_text, tokens_used, provider, tool_id = llm_reply.content, llm_reply.tokens_used, llm_reply.provider, None

        user_record = ChatMessageRecord(
            message_id=f"msg-{uuid.uuid4().hex[:12]}", conversation_id=conv_id, user_id=payload.user_id,
            role="user", content=payload.message, intent=decision.intent, tokens_used=0, tool_id=tool_id, created_at=now,
        )
        assistant_record = ChatMessageRecord(
            message_id=f"msg-{uuid.uuid4().hex[:12]}", conversation_id=conv_id, user_id=payload.user_id,
            role="assistant", content=reply_text, intent=decision.intent, tokens_used=tokens_used, tool_id=tool_id, created_at=utc_now_iso(),
        )
        conversation = {
            "conversation_id": conv_id, "user_id": payload.user_id,
            "title": build_title(payload.message), "last_message_preview": reply_text[:120], "updated_at": assistant_record.created_at,
        }
        await self._store.append_batch([user_record.model_dump(), assistant_record.model_dump()], conversation)
        backend = "astra-cassandra" if isinstance(self._store, AstraChatStore) else "in-memory"
        return ChatSendResponse(
            conversation_id=conv_id, user_message=user_record, assistant_message=assistant_record,
            intent=decision.intent, skip_llm=decision.skip_llm, tokens_used=tokens_used,
            estimated_tokens_saved=decision.estimated_tokens_saved, provider=provider,
            tool_invocation=decision.tool_invocation, storage_backend=backend,
        )
