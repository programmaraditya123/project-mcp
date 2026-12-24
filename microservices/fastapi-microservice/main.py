"""Minimal FastAPI health service for Project-MCP."""
from __future__ import annotations

import os
import uuid
from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel

SERVICE_NAME = "fastapi-microservice"
LIVE_MESSAGE = "your fastapi backend is live"


class HealthResponse(BaseModel):
    """Structured health and liveness payload."""

    status: str
    service: str
    environment: str
    message: str
    request_id: str | None = None


def build_health_payload(request: Request) -> HealthResponse:
    """Create a consistent JSON health payload with correlation ID."""
    return HealthResponse(
        status="ok",
        service=os.environ.get("SERVICE_NAME", SERVICE_NAME),
        environment=os.environ.get("ENVIRONMENT", "development"),
        message=LIVE_MESSAGE,
        request_id=getattr(request.state, "request_id", None),
    )


def create_app() -> FastAPI:
    """Create and configure the minimal FastAPI health application."""
    app = FastAPI(title="Project-MCP FastAPI Health Service", version="1.0.0")

    @app.middleware("http")
    async def attach_request_id(request: Request, call_next) -> Response:
        request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["x-request-id"] = request_id
        return response

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, _exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=500,
            content={
                "error": "INTERNAL_ERROR",
                "message": "Internal server error",
                "request_id": getattr(request.state, "request_id", None),
            },
        )

    @app.get("/", response_model=HealthResponse)
    async def root_live(request: Request) -> HealthResponse:
        return build_health_payload(request)

    @app.get("/health", response_model=HealthResponse)
    async def health_check(request: Request) -> HealthResponse:
        return build_health_payload(request)

    @app.get("/api/v1/health", response_model=HealthResponse)
    async def api_health(request: Request) -> HealthResponse:
        return build_health_payload(request)

    @app.get("/api/v1/live", response_model=HealthResponse)
    async def api_live(request: Request) -> HealthResponse:
        return build_health_payload(request)

    return app


app = create_app()
