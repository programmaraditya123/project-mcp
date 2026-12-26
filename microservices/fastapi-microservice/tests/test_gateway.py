"""Tests for the low-token Chat Gateway intent router and tool registry."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from main import create_app


def _make_settings() -> Settings:
    return Settings(
        service_name="fastapi-microservice",
        environment="test",
        internal_service_secret="test-secret",
        llm_provider="krutrim",
        llm_model="gpt-oss-120b",
        krutrim_api_key="",
        krutrim_base_url="https://cloud.olakrutrim.com/v1",
        astra_api_endpoint="",
        astra_application_token="",
        astra_keyspace="project_mcp_logs",
        voice_provider="groq",
        groq_api_key="",
        groq_whisper_model="whisper-large-v3-turbo",
        deepgram_api_key="",
        elevenlabs_api_key="",
        voice_match_threshold=0.72,
    )


@pytest.fixture()
def client() -> TestClient:
    return TestClient(create_app(_make_settings()))


def test_merge_pdf_routes_to_tool_without_llm(client: TestClient) -> None:
    headers = {"x-internal-secret": "test-secret"}
    res = client.post(
        "/internal/v1/gateway/route",
        headers=headers,
        json={"message": "Can you merge PDF files for me?", "attachments": ["a.pdf", "b.pdf"]},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["intent"] == "tool_action"
    assert body["skip_llm"] is True
    assert body["estimated_tokens_saved"] > 0
    assert body["tool_invocation"]["tool_id"] == "pdf.merge"


def test_open_chat_falls_through_to_llm(client: TestClient) -> None:
    headers = {"x-internal-secret": "test-secret"}
    res = client.post(
        "/internal/v1/gateway/route",
        headers=headers,
        json={"message": "What is the capital of Japan?"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["intent"] == "chat"
    assert body["skip_llm"] is False
    assert body["tool_invocation"] is None


def test_gateway_requires_internal_secret(client: TestClient) -> None:
    res = client.get("/internal/v1/gateway/tools")
    assert res.status_code == 401
    ok = client.get("/internal/v1/gateway/tools", headers={"x-internal-secret": "test-secret"})
    assert ok.status_code == 200
    assert any(tool["id"] == "pdf.merge" for tool in ok.json())
