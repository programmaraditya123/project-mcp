"""Modular FastAPI microservice for TokenlessAI (Voice Auth, Chat, Low-Token Gateway)."""
from __future__ import annotations

import uuid
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.core.cassandra_store import create_chat_store
from app.core.config import Settings, load_settings
from app.core.security import build_error_payload
from app.modules.chat.llm_adapter import create_llm_adapter
from app.modules.chat.routes import router as chat_router
from app.modules.gateway.registry import default_tool_registry
from app.modules.gateway.routes import router as gateway_router
from app.modules.voice_auth.providers import create_voice_provider
from app.modules.voice_auth.routes import router as voice_router

LIVE_MESSAGE = "your fastapi backend is live"


class HealthResponse(BaseModel):
    """Structured health and liveness payload."""
    status: str
    service: str
    environment: str
    message: str
    request_id: str | None = None

def build_health_payload(request: Request, settings: Settings) -> HealthResponse:
    """Create a consistent JSON health payload with correlation ID."""
    return HealthResponse(
        status="ok",
        service=settings.service_name,
        environment=settings.environment,
        message=LIVE_MESSAGE,
        request_id=getattr(request.state, "request_id", None),
    )


def create_app(settings_override: Settings | None = None) -> FastAPI:
    """Create and configure the modular FastAPI microservice."""
    if settings_override is None and (Path(__file__).resolve().parent / ".env").exists():
        load_dotenv(Path(__file__).resolve().parent / ".env", override=False)
    settings = settings_override or load_settings()
    app = FastAPI(title="TokenlessAI FastAPI Microservice", version="2.0.0")
    app.state.settings = settings
    app.state.chat_store = create_chat_store(settings)
    app.state.llm_adapter = create_llm_adapter(settings)
    app.state.tool_registry = default_tool_registry
    app.state.voice_provider = create_voice_provider(settings)

    @app.middleware("http")
    async def attach_request_id(request: Request, call_next) -> Response:
        request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["x-request-id"] = request_id
        return response

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, _exc: Exception) -> JSONResponse:
        return JSONResponse(status_code=500, content=build_error_payload("INTERNAL_ERROR", "Internal server error", getattr(request.state, "request_id", None)))

    @app.get("/", response_model=HealthResponse)
    @app.get("/health", response_model=HealthResponse)
    @app.get("/api/v1/health", response_model=HealthResponse)
    @app.get("/api/v1/live", response_model=HealthResponse)
    async def health(request: Request) -> HealthResponse:
        return build_health_payload(request, settings)

    app.include_router(gateway_router)
    app.include_router(chat_router)
    app.include_router(voice_router)
    return app


app = create_app()
