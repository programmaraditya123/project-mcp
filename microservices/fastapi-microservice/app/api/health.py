"""Live status and health endpoints for fastapi-microservice."""
from __future__ import annotations

from fastapi import APIRouter, Request
from pydantic import BaseModel

from app.core.config import get_settings

LIVE_MESSAGE = "your fastapi backend is live"
router = APIRouter(tags=["health"])


class LiveStatusResponse(BaseModel):
    """Structured liveness response payload."""

    status: str
    service: str
    environment: str
    message: str
    provider: str
    model: str
    log_backend: str
    request_id: str | None = None


def _build_live_payload(request: Request) -> LiveStatusResponse:
    """Construct consistent liveness response with active AI model & log backend."""
    settings = get_settings()
    models = getattr(request.app.state, "models", None)
    chat_logger = getattr(request.app.state, "chat_logger", None)
    provider, model = models.get_selection() if models else (settings.llm_provider, settings.llm_model)
    log_backend = chat_logger.backend if chat_logger else "memory_fallback"
    return LiveStatusResponse(
        status="ok",
        service=settings.service_name,
        environment=settings.environment,
        message=LIVE_MESSAGE,
        provider=provider,
        model=model,
        log_backend=log_backend,
        request_id=getattr(request.state, "request_id", None),
    )


@router.get("/", response_model=LiveStatusResponse)
async def root_live(request: Request) -> LiveStatusResponse:
    """Return live confirmation at service root."""
    return _build_live_payload(request)


@router.get("/health", response_model=LiveStatusResponse)
async def health_check(request: Request) -> LiveStatusResponse:
    """Return service health status for gateway and platform probes."""
    return _build_live_payload(request)


@router.get("/api/v1/live", response_model=LiveStatusResponse)
async def api_live(request: Request) -> LiveStatusResponse:
    """Return live confirmation under versioned API prefix."""
    return _build_live_payload(request)
