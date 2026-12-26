"""Unit and route tests for fastapi-microservice health and mounted modules."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from main import create_app
from server import resolve_listen_port


def _test_settings() -> Settings:
    return Settings(
        service_name="fastapi-microservice", environment="test", internal_service_secret="test-secret",
        llm_provider="krutrim", llm_model="gpt-oss-120b", krutrim_api_key="", krutrim_base_url="https://cloud.olakrutrim.com/v1",
        astra_api_endpoint="", astra_application_token="", astra_keyspace="project_mcp_logs",
        voice_provider="groq", groq_api_key="", groq_whisper_model="whisper-large-v3-turbo",
        deepgram_api_key="", elevenlabs_api_key="", voice_match_threshold=0.72,
    )


@pytest.fixture()
def client() -> TestClient:
    """Create isolated FastAPI TestClient per test."""
    return TestClient(create_app(_test_settings()))


@pytest.mark.parametrize("path", ["/", "/health", "/api/v1/health", "/api/v1/live"])
def test_health_endpoints_return_ok(client: TestClient, path: str) -> None:
    """Ensure all health routes return 200 with correlation IDs."""
    response = client.get(path, headers={"x-request-id": "req-fastapi-123"})
    assert response.status_code == 200
    assert response.headers["x-request-id"] == "req-fastapi-123"
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "fastapi-microservice"
    assert payload["message"] == "your fastapi backend is live"
    assert payload["request_id"] == "req-fastapi-123"


def test_internal_chat_requires_secret(client: TestClient) -> None:
    """Protected internal chat routes must reject unauthenticated calls."""
    response = client.post("/internal/v1/chat/send", json={"user_id": "u-1", "message": "hi"})
    assert response.status_code == 401


def test_resolve_listen_port_precedence(monkeypatch: pytest.MonkeyPatch) -> None:
    """Catalyst platform port must take precedence over PORT and default 8000."""
    monkeypatch.delenv("X_ZOHO_CATALYST_LISTEN_PORT", raising=False)
    monkeypatch.delenv("PORT", raising=False)
    assert resolve_listen_port() == 8000
    monkeypatch.setenv("PORT", "9100")
    assert resolve_listen_port() == 9100
    monkeypatch.setenv("X_ZOHO_CATALYST_LISTEN_PORT", "4600")
    assert resolve_listen_port() == 4600
