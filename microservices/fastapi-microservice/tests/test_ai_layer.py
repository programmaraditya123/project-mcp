"""Tests for Krutrim model switching, MCP tool calling, SSE streaming, and user logs."""
from __future__ import annotations

from collections.abc import AsyncIterator
from typing import Any
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.llm.base import BaseLLMAdapter, NormalizedChunk
from app.schemas.chat import ModelDescriptorResponse
from main import create_app

HEADERS = {"x-internal-secret": "dev-internal-secret"}


class FakeKrutrimAdapter(BaseLLMAdapter):
    """Deterministic fake Krutrim adapter simulating tool-call + streamed answer."""

    provider_name = "krutrim"

    def is_configured(self) -> bool:
        return True

    def list_models(self) -> list[ModelDescriptorResponse]:
        return [ModelDescriptorResponse(id="gpt-oss-120b", label="GPT OSS 120B", provider="krutrim", description="Test")]

    async def stream_chat(self, *, model: str, messages: list[dict[str, Any]], tools: list[dict[str, Any]], max_tokens: int) -> AsyncIterator[NormalizedChunk]:
        if not any(m.get("role") == "tool" for m in messages):
            yield NormalizedChunk(kind="tool_calls", tool_calls=[{"id": "call_1", "type": "function", "function": {"name": "calculate_math", "arguments": '{"expression": "12 * 7"}'}}], finish_reason="tool_calls")
            return
        yield NormalizedChunk(kind="token", delta=f"[{model}] Result is 84.")
        yield NormalizedChunk(kind="done", finish_reason="stop")


def test_models_switch_tools_and_streaming_logs() -> None:
    """Verify auth guard, runtime model switch, MCP tool execution, and user log persistence."""
    get_settings.cache_clear()
    app = create_app()
    with TestClient(app) as client:
        assert client.get("/internal/v1/models").status_code == 401
        app.state.models.register_adapter(FakeKrutrimAdapter())

        switched = client.post("/internal/v1/models/select", headers=HEADERS, json={"provider": "krutrim", "model": "gemma-4-31b-it"})
        assert switched.status_code == 200
        assert switched.json()["default_model"] == "gemma-4-31b-it"

        tools = client.get("/internal/v1/tools", headers=HEADERS)
        assert tools.status_code == 200
        assert any(t["name"] == "calculate_math" for t in tools.json())

        stream = client.post(
            "/internal/v1/chat/stream",
            headers=HEADERS,
            json={"request_id": "r1", "user_id": "u-42", "username": "aditya", "conversation_id": "c-1", "messages": [{"role": "user", "content": "What is 12 * 7?"}]},
        )
        assert stream.status_code == 200
        body = stream.text
        assert "event: tool_call" in body
        assert "event: tool_result" in body
        assert "[gemma-4-31b-it] Result is 84." in body

        logs = client.get("/internal/v1/logs/u-42", headers=HEADERS)
        assert logs.status_code == 200
        items = logs.json()["logs"]
        assert len(items) == 1
        assert items[0]["question"] == "What is 12 * 7?"
        assert items[0]["tools_used"][0]["name"] == "calculate_math"
        assert items[0]["tools_used"][0]["result"]["result"] == 84
