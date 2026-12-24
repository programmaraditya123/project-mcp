"""Unit and route tests for minimal fastapi-microservice health endpoints."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from main import create_app
from server import resolve_listen_port


@pytest.fixture()
def client() -> TestClient:
    """Create isolated FastAPI TestClient per test."""
    return TestClient(create_app())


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


def test_removed_chat_route_returns_404(client: TestClient) -> None:
    """Ensure removed chat routes are no longer mounted."""
    response = client.post("/internal/v1/chat", json={})
    assert response.status_code == 404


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
