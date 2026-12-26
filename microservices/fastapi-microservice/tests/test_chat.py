"""Tests for Cassandra-backed chat conversations and zero-token gateway shortcut."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.modules.chat.llm_adapter import LLMResult
from main import create_app


class FakeLLM:
    def __init__(self) -> None:
        self.calls = 0

    async def generate(self, messages: list[dict[str, str]]) -> LLMResult:
        self.calls += 1
        return LLMResult(content=f"Echo: {messages[-1]['content']}", tokens_used=42, provider="fake-llm")


def _make_settings() -> Settings:
    return Settings(
        service_name="fastapi-microservice", environment="test", internal_service_secret="test-secret",
        llm_provider="krutrim", llm_model="gpt-oss-120b", krutrim_api_key="", krutrim_base_url="https://cloud.olakrutrim.com/v1",
        astra_api_endpoint="", astra_application_token="", astra_keyspace="project_mcp_logs",
        voice_provider="groq", groq_api_key="", groq_whisper_model="whisper-large-v3-turbo",
        deepgram_api_key="", elevenlabs_api_key="", voice_match_threshold=0.72,
    )


def test_chat_skips_llm_for_pdf_merge_and_persists_to_store() -> None:
    app = create_app(_make_settings())
    fake_llm = FakeLLM()
    app.state.llm_adapter = fake_llm
    client = TestClient(app)
    headers = {"x-internal-secret": "test-secret"}

    res = client.post(
        "/internal/v1/chat/send",
        headers=headers,
        json={"user_id": "u-1", "message": "Please merge PDF files"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["skip_llm"] is True
    assert body["tokens_used"] == 0
    assert body["tool_invocation"]["tool_id"] == "pdf.merge"
    assert fake_llm.calls == 0

    convs = client.get("/internal/v1/chat/conversations", headers=headers, params={"user_id": "u-1"})
    assert convs.status_code == 200
    assert len(convs.json()) == 1

    msgs = client.get(
        f"/internal/v1/chat/conversations/{body['conversation_id']}/messages",
        headers=headers,
        params={"user_id": "u-1"},
    )
    assert msgs.status_code == 200
    assert len(msgs.json()["messages"]) == 2


def test_chat_calls_llm_for_general_question() -> None:
    app = create_app(_make_settings())
    fake_llm = FakeLLM()
    app.state.llm_adapter = fake_llm
    client = TestClient(app)
    headers = {"x-internal-secret": "test-secret"}

    res = client.post(
        "/internal/v1/chat/send",
        headers=headers,
        json={"user_id": "u-2", "message": "Explain Cassandra partitions"},
    )
    assert res.status_code == 200
    assert res.json()["skip_llm"] is False
    assert res.json()["tokens_used"] == 42
    assert fake_llm.calls == 1
