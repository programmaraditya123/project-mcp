"""FastAPI application factory, request correlation middleware, and error handling."""
from __future__ import annotations

import logging
import uuid
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse

from app.api.health import router as health_router
from app.core.config import get_settings

logger = logging.getLogger("fastapi-microservice")


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Initialize settings on startup and log clean shutdown."""
    settings = get_settings()
    logger.info("Starting %s in %s mode", settings.service_name, settings.environment)
    yield
    logger.info("Shutting down %s", settings.service_name)


def create_app() -> FastAPI:
    """Build and configure the FastAPI application instance."""
    settings = get_settings()
    app = FastAPI(
        title="Project-MCP FastAPI Microservice",
        version="0.1.0",
        lifespan=lifespan,
    )

    @app.middleware("http")
    async def attach_request_id(request: Request, call_next) -> Response:
        request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["x-request-id"] = request_id
        return response

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, _exc: Exception) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=500,
            content={
                "error": "INTERNAL_ERROR",
                "message": "Internal server error",
                "request_id": request_id,
            },
        )

    app.include_router(health_router)
    logger.debug("Mounted routes for %s", settings.service_name)
    return app


app = create_app()
