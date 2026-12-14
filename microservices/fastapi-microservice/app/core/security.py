"""Internal service-to-service authentication helpers."""
from __future__ import annotations

import hmac
from fastapi import Header, HTTPException, Request, status

from app.core.config import get_settings


def _unauthorized(detail: str) -> HTTPException:
    """Create standardized 401 HTTPException for invalid internal callers."""
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail={"error": "UNAUTHORIZED", "message": detail},
    )


async def verify_internal_secret(
    request: Request,
    x_internal_secret: str | None = Header(default=None),
) -> str:
    """Validate x-internal-secret header using constant-time comparison."""
    settings = get_settings()
    expected = settings.internal_service_secret
    if not expected:
        raise _unauthorized("Internal service secret is not configured")
    if not x_internal_secret or not hmac.compare_digest(x_internal_secret, expected):
        raise _unauthorized("Invalid internal service credentials")
    return getattr(request.state, "request_id", "")


def has_internal_secret_configured() -> bool:
    """Return True if a non-default internal secret is configured."""
    secret = get_settings().internal_service_secret
    return bool(secret and secret != "dev-internal-secret")


def mask_secret(value: str) -> str:
    """Return redacted representation safe for diagnostic output."""
    if not value:
        return "<unset>"
    if len(value) <= 8:
        return "***"
    return f"{value[:4]}...{value[-2:]}"
