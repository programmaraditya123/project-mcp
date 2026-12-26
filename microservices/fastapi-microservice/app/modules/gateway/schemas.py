"""Pydantic schemas for the low-token Chat Gateway and Tool Registry."""
from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field

IntentType = Literal["tool_action", "chat"]
ToolKind = Literal["mcp_tool", "builtin_service", "external_api"]


class ToolDescriptor(BaseModel):
    """Metadata describing a routable MCP tool or future backend technology."""

    id: str
    name: str
    kind: ToolKind
    description: str
    keywords: list[str]
    required_inputs: list[str] = Field(default_factory=list)
    enabled: bool = True


class ToolInvocation(BaseModel):
    """Structured directive telling fastify-backend or clients what tool to invoke."""

    tool_id: str
    tool_name: str
    kind: ToolKind
    confidence: float
    arguments: dict[str, Any] = Field(default_factory=dict)
    required_inputs: list[str] = Field(default_factory=list)


class GatewayRouteRequest(BaseModel):
    """Incoming message evaluated before spending LLM tokens."""

    message: str = Field(min_length=1, max_length=4000)
    attachments: list[str] = Field(default_factory=list)


class GatewayRouteResponse(BaseModel):
    """Deterministic routing decision with token-savings estimate."""

    intent: IntentType
    skip_llm: bool
    estimated_tokens_saved: int
    reason: str
    tool_invocation: ToolInvocation | None = None
