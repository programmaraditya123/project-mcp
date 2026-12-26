"""Internal service authentication and correlation ID helpers."""
from __future__ import annotations

import hmac
from fastapi import Header, HTTPException, Request, status

from app.core.config import Settings


def get_settings(request: Request) -> Settings:
    """Retrieve immutable application settings stored on app.state."""
    return request.app.state.settings


def get_request_id(request: Request) -> str:
    """Return the correlation request ID assigned by HTTP middleware."""
    return str(getattr(request.state, "request_id", ""))


async def verify_internal_secret(
    request: Request,
    x_internal_secret: str | None = Header(default=None),
) -> None:
    """Validate x-internal-secret using constant-time comparison."""
    settings: Settings = get_settings(request)
    expected = settings.internal_service_secret
    if not expected:
        if settings.environment == "production":
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Internal service authentication is not configured",
            )
        return

    if not x_internal_secret or not hmac.compare_digest(x_internal_secret, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing internal service credential",
        )


def build_error_payload(code: str, message: str, request_id: str | None) -> dict[str, str | None]:
    """Return a consistent structured error dictionary across modules."""
    return {"error": code, "message": message, "request_id": request_id}
