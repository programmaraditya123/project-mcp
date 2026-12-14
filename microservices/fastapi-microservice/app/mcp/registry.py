"""MCP tool registry, LLM schema exporter, and timed execution wrapper."""
from __future__ import annotations

from dataclasses import dataclass
import time
from typing import Any, Callable

from app.mcp.builtin_tools import BUILTIN_TOOL_SPECS
from app.schemas.chat import ToolDescriptorResponse, ToolExecutionRecord


@dataclass(slots=True)
class RegisteredTool:
    """Internal definition pairing JSON Schema metadata with its Python handler."""

    name: str
    description: str
    how_it_works: str
    input_schema: dict[str, Any]
    fn: Callable[[dict[str, Any]], Any]


class MCPToolRegistry:
    """Manages callable MCP tools and captures execution metadata for Cassandra logs."""

    def __init__(self) -> None:
        self._tools: dict[str, RegisteredTool] = {}
        for spec in BUILTIN_TOOL_SPECS:
            self.register(RegisteredTool(**spec))

    def register(self, tool: RegisteredTool) -> None:
        """Register or replace an MCP tool by unique name."""
        self._tools[tool.name] = tool

    def list_tools(self) -> list[ToolDescriptorResponse]:
        """Return UI-friendly list of tools and how each works."""
        return [
            ToolDescriptorResponse(
                name=t.name, description=t.description, how_it_works=t.how_it_works, input_schema=t.input_schema
            )
            for t in self._tools.values()
        ]

    def to_llm_tools(self) -> list[dict[str, Any]]:
        """Export registered tools in OpenAI/Krutrim function-calling schema."""
        return [
            {"type": "function", "function": {"name": t.name, "description": t.description, "parameters": t.input_schema}}
            for t in self._tools.values()
        ]

    def execute_tool(self, call_id: str, name: str, arguments: dict[str, Any]) -> ToolExecutionRecord:
        """Execute a tool safely, measuring latency and capturing errors."""
        tool = self._tools.get(name)
        if not tool:
            return ToolExecutionRecord(
                call_id=call_id, name=name, description="Unknown MCP tool",
                how_it_works="Tool is not registered in MCPToolRegistry.",
                arguments=arguments, result={"error": f"Unknown tool: {name}"}, status="error", latency_ms=0,
            )
        started = time.perf_counter()
        try:
            output = tool.fn(arguments)
            elapsed = int((time.perf_counter() - started) * 1000)
            return ToolExecutionRecord(
                call_id=call_id, name=tool.name, description=tool.description,
                how_it_works=tool.how_it_works, arguments=arguments, result=output, status="ok", latency_ms=elapsed,
            )
        except Exception as exc:
            elapsed = int((time.perf_counter() - started) * 1000)
            return ToolExecutionRecord(
                call_id=call_id, name=tool.name, description=tool.description,
                how_it_works=tool.how_it_works, arguments=arguments, result={"error": str(exc)}, status="error", latency_ms=elapsed,
            )
