"""Pydantic v2 request and response schemas for AI chat, models, and MCP tools."""
from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field
from app.schemas.mcp import ExternalMcpTool


class ChatMessage(BaseModel):
    """Single conversation turn compatible with OpenAI/Krutrim chat completions."""

    role: Literal["system", "user", "assistant", "tool"]
    content: str | None = None
    tool_calls: list[dict[str, Any]] | None = None
    tool_call_id: str | None = None
    name: str | None = None


class ToolExecutionRecord(BaseModel):
    """Structured trace of one MCP tool invocation and how it executed."""

    call_id: str
    name: str
    description: str
    how_it_works: str
    arguments: dict[str, Any] = Field(default_factory=dict)
    result: Any = None
    status: Literal["ok", "error"] = "ok"
    latency_ms: int = 0


class ChatStreamRequest(BaseModel):
    """Validated payload from fastify-backend for streaming AI + MCP turns."""

    request_id: str = Field(min_length=1, max_length=128)
    user_id: str = Field(min_length=1, max_length=128)
    username: str | None = Field(default=None, max_length=64)
    conversation_id: str = Field(default="default", min_length=1, max_length=128)
    provider: str | None = Field(default=None, max_length=64)
    model: str | None = Field(default=None, max_length=128)
    messages: list[ChatMessage] = Field(min_length=1, max_length=60)
    enable_tools: bool = True
    max_tokens: int = Field(default=2048, ge=64, le=8192)
    external_tools: list[ExternalMcpTool] = Field(default_factory=list)
    tool_callback_url: str | None = Field(default=None, max_length=512)


class ModelSelectRequest(BaseModel):
    """Runtime model switch request."""

    provider: str = Field(default="krutrim", min_length=1, max_length=64)
    model: str = Field(min_length=1, max_length=128)


class ModelDescriptorResponse(BaseModel):
    """Catalog metadata for a selectable AI model."""

    id: str
    label: str
    provider: str
    description: str


class ModelCatalogResponse(BaseModel):
    """Current active provider/model and selectable model options."""

    default_provider: str
    default_model: str
    configured: bool
    models: list[ModelDescriptorResponse]


class ToolDescriptorResponse(BaseModel):
    """Public MCP tool metadata exposed to the UI."""

    name: str
    description: str
    how_it_works: str
    input_schema: dict[str, Any]
