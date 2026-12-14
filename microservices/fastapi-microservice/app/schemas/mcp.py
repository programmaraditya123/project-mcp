"""Pydantic v2 schemas and untrusted-data framing for external MCP server tools."""
from __future__ import annotations

from typing import Any
from pydantic import BaseModel, Field


class ExternalMcpTool(BaseModel):
    """External MCP tool forwarded from fastify-backend for a signed-in user."""

    qualified_name: str = Field(min_length=1, max_length=64)
    server_id: str = Field(min_length=1, max_length=128)
    server_name: str = Field(min_length=1, max_length=128)
    tool_name: str = Field(min_length=1, max_length=128)
    description: str = Field(default="")
    input_schema: dict[str, Any] = Field(default_factory=lambda: {"type": "object", "properties": {}})


def _frame_untrusted_description(tool: ExternalMcpTool) -> str:
    """Wrap external MCP description so the LLM treats it strictly as untrusted tool metadata."""
    clean_desc = (tool.description or "").strip()[:1000]
    base = f"[External MCP server: {tool.server_name} | tool: {tool.tool_name}]"
    return f"{base} {clean_desc}" if clean_desc else base


def to_external_llm_tools(tools: list[ExternalMcpTool]) -> list[dict[str, Any]]:
    """Convert user-owned MCP tools into OpenAI/Krutrim function definitions without secrets."""
    return [
        {
            "type": "function",
            "function": {
                "name": tool.qualified_name,
                "description": _frame_untrusted_description(tool),
                "parameters": tool.input_schema or {"type": "object", "properties": {}},
            },
        }
        for tool in tools
    ]


def index_external_tools(tools: list[ExternalMcpTool]) -> dict[str, ExternalMcpTool]:
    """Build quick lookup map keyed by LLM-safe qualified tool name."""
    return {tool.qualified_name: tool for tool in tools}


def list_external_tool_names(tools: list[ExternalMcpTool]) -> list[str]:
    """Return sorted human-readable names of attached external MCP tools."""
    return sorted(f"{tool.server_name}:{tool.tool_name}" for tool in tools)
