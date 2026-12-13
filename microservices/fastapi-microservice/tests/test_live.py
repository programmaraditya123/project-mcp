"""Unit and route tests for fastapi-microservice live endpoints and port resolution."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings, resolve_listen_port
from main import create_app


@pytest.fixture()
def client() -> TestClient:
    """Create isolated FastAPI TestClient per test."""
    get_settings.cache_clear()
    return TestClient(create_app())


@pytest.mark.parametrize("path", ["/", "/health", "/api/v1/live"])
def test_live_endpoints_return_expected_message(client: TestClient, path: str) -> None:
    """Ensure live and health routes return 200 and expected message."""
    response = client.get(path, headers={"x-request-id": "req-test-123"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "fastapi-microservice"
    assert payload["message"] == "your fastapi backend is live"
    assert payload["request_id"] == "req-test-123"
    assert response.headers["x-request-id"] == "req-test-123"


def test_resolve_listen_port_precedence(monkeypatch: pytest.MonkeyPatch) -> None:
    """Catalyst platform port must take precedence over PORT and default 8000."""
    monkeypatch.delenv("X_ZOHO_CATALYST_LISTEN_PORT", raising=False)
    monkeypatch.delenv("PORT", raising=False)
    assert resolve_listen_port() == 8000

    monkeypatch.setenv("PORT", "9100")
    assert resolve_listen_port() == 9100

    monkeypatch.setenv("X_ZOHO_CATALYST_LISTEN_PORT", "4600")
    assert resolve_listen_port() == 4600


def test_resolve_listen_port_rejects_invalid_values(monkeypatch: pytest.MonkeyPatch) -> None:
    """Invalid or out-of-range port numbers must raise RuntimeError."""
    monkeypatch.setenv("X_ZOHO_CATALYST_LISTEN_PORT", "not-a-number")
    with pytest.raises(RuntimeError):
        resolve_listen_port()

    monkeypatch.setenv("X_ZOHO_CATALYST_LISTEN_PORT", "70000")
    with pytest.raises(RuntimeError):
        resolve_listen_port()
