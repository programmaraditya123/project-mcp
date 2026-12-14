"""FastAPI application factory, lifespan wiring, correlation IDs, and error handling."""
from __future__ import annotations

from contextlib import asynccontextmanager
import logging
from typing import AsyncIterator
import uuid

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
import httpx

from app.api.chat import router as chat_router
from app.api.conversations import router as conversations_router
from app.api.health import router as health_router
from app.core.config import get_settings
from app.llm.krutrim_adapter import KrutrimAdapter
from app.llm.registry import ModelRegistry
from app.logs.cassandra_logger import CassandraChatLogger
from app.logs.conversation_store import CassandraConversationStore
from app.mcp.registry import MCPToolRegistry
from app.services.chat_service import ChatOrchestrator

logger = logging.getLogger("fastapi-microservice")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Initialize shared HTTP pool, Krutrim adapter, MCP tools, logs, and conversation store."""
    settings = get_settings()
    http_client = httpx.AsyncClient()
    models = ModelRegistry(settings)
    models.register_adapter(KrutrimAdapter(http_client, settings))
    tools = MCPToolRegistry()
    chat_logger = CassandraChatLogger(http_client, settings)
    conversation_store = CassandraConversationStore(http_client, settings)
    app.state.http_client, app.state.models, app.state.tools = http_client, models, tools
    app.state.chat_logger, app.state.conversation_store = chat_logger, conversation_store
    app.state.orchestrator = ChatOrchestrator(models, tools, chat_logger, http_client, settings.internal_service_secret, conversation_store)
    logger.info("Started %s (%s/%s)", settings.service_name, settings.llm_provider, settings.llm_model)
    yield
    await http_client.aclose()


def create_app() -> FastAPI:
    """Build and configure the FastAPI application instance."""
    app = FastAPI(title="Project-MCP FastAPI Microservice", version="0.2.0", lifespan=lifespan)

    @app.middleware("http")
    async def attach_request_id(request: Request, call_next) -> Response:
        request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["x-request-id"] = request_id
        return response

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, _exc: Exception) -> JSONResponse:
        return JSONResponse(status_code=500, content={"error": "INTERNAL_ERROR", "message": "Internal server error", "request_id": getattr(request.state, "request_id", None)})

    app.include_router(health_router)
    app.include_router(chat_router)
    app.include_router(conversations_router)
    return app


app = create_app()
