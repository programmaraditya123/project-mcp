"""Extensible registry of MCP tools and future technologies for chat routing."""
from __future__ import annotations

from app.modules.gateway.schemas import ToolDescriptor


class ToolRegistry:
    """In-memory pluggable tool catalog matching user intent without LLM calls."""

    def __init__(self, tools: list[ToolDescriptor] | None = None) -> None:
        self._tools: dict[str, ToolDescriptor] = {}
        for tool in tools or DEFAULT_TOOLS:
            self.register(tool)

    def register(self, tool: ToolDescriptor) -> None:
        """Register or replace a tool descriptor."""
        self._tools[tool.id] = tool

    def list_tools(self, only_enabled: bool = True) -> list[ToolDescriptor]:
        """Return all registered tools in deterministic order."""
        items = list(self._tools.values())
        return [t for t in items if t.enabled] if only_enabled else items

    def get(self, tool_id: str) -> ToolDescriptor | None:
        """Fetch a single tool by its identifier."""
        return self._tools.get(tool_id)


DEFAULT_TOOLS: list[ToolDescriptor] = [
    ToolDescriptor(
        id="pdf.merge",
        name="Merge PDF files",
        kind="mcp_tool",
        description="Combine multiple PDF documents into a single file in order.",
        keywords=["merge pdf", "combine pdf", "join pdf", "merge two pdf", "pdf merge"],
        required_inputs=["files"],
    ),
    ToolDescriptor(
        id="pdf.split",
        name="Split PDF file",
        kind="mcp_tool",
        description="Extract specific page ranges or split a PDF into individual files.",
        keywords=["split pdf", "extract pdf pages", "separate pdf"],
        required_inputs=["file", "pages"],
    ),
    ToolDescriptor(
        id="pdf.compress",
        name="Compress PDF file",
        kind="mcp_tool",
        description="Reduce PDF file size while keeping text and images readable.",
        keywords=["compress pdf", "reduce pdf size", "shrink pdf"],
        required_inputs=["file"],
    ),
    ToolDescriptor(
        id="doc.summarize",
        name="Summarize document",
        kind="builtin_service",
        description="Create a concise summary from an uploaded document.",
        keywords=["summarize pdf", "summarize document", "tldr doc"],
        required_inputs=["file"],
    ),
]


default_tool_registry = ToolRegistry()
