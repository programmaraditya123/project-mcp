"""Tests for separate Cassandra/Astra conversation history persistence and CRUD routes."""
from __future__ import annotations

from collections.abc import AsyncIterator
from typing import Any
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.llm.base import BaseLLMAdapter, NormalizedChunk
from app.schemas.chat import ModelDescriptorResponse
from main import create_app

HEADERS = {"x-internal-secret": "dev-internal-secret"}


class EchoAdapter(BaseLLMAdapter):
    """Minimal adapter returning deterministic streamed replies."""

    provider_name = "krutrim"

    def is_configured(self) -> bool:
        return True

    def list_models(self) -> list[ModelDescriptorResponse]:
        return [ModelDescriptorResponse(id="gpt-oss-120b", label="GPT", provider="krutrim", description="Test")]

    async def stream_chat(self, *, model: str, messages: list[dict[str, Any]], tools: list[dict[str, Any]], max_tokens: int) -> AsyncIterator[NormalizedChunk]:
        last = next((m["content"] for m in reversed(messages) if m.get("role") == "user"), "")
        yield NormalizedChunk(kind="token", delta=f"Reply: {last}")
        yield NormalizedChunk(kind="done", finish_reason="stop")


def test_separate_conversation_history_and_logs() -> None:
    """Verify conversations and messages persist separately from audit logs with CRUD support."""
    get_settings.cache_clear()
    app = create_app()
    with TestClient(app) as client:
        app.state.models.register_adapter(EchoAdapter())

        client.post("/internal/v1/chat/stream", headers=HEADERS, json={"request_id": "r1", "user_id": "u-9", "conversation_id": "conv-1", "messages": [{"role": "user", "content": "First chat turn 1"}]})
        client.post("/internal/v1/chat/stream", headers=HEADERS, json={"request_id": "r2", "user_id": "u-9", "conversation_id": "conv-1", "messages": [{"role": "user", "content": "First chat turn 1"}, {"role": "assistant", "content": "Reply: First chat turn 1"}, {"role": "user", "content": "First chat turn 2"}]})
        client.post("/internal/v1/chat/stream", headers=HEADERS, json={"request_id": "r3", "user_id": "u-9", "conversation_id": "conv-2", "messages": [{"role": "user", "content": "Second chat"}]})

        listing = client.get("/internal/v1/conversations/u-9", headers=HEADERS)
        assert listing.status_code == 200
        convs = listing.json()["conversations"]
        assert len(convs) == 2

        detail = client.get("/internal/v1/conversations/u-9/conv-1", headers=HEADERS)
        assert detail.status_code == 200
        assert [m["sequence"] for m in detail.json()["messages"]] == [1, 2, 3, 4]

        patched = client.patch("/internal/v1/conversations/u-9/conv-1", headers=HEADERS, json={"title": "Renamed Chat", "pinned": True})
        assert patched.status_code == 200
        assert patched.json()["conversation"]["pinned"] is True
        assert patched.json()["conversation"]["title"] == "Renamed Chat"

        deleted = client.delete("/internal/v1/conversations/u-9/conv-2", headers=HEADERS)
        assert deleted.status_code == 200
        assert len(client.get("/internal/v1/conversations/u-9", headers=HEADERS).json()["conversations"]) == 1
        assert len(client.get("/internal/v1/logs/u-9", headers=HEADERS).json()["logs"]) == 3
