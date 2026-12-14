"""Pydantic v2 schemas for per-user Cassandra chat Q&A and tool audit logs."""
from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

from app.schemas.chat import ToolExecutionRecord

StorageBackend = Literal["astra_db", "cassandra", "memory_fallback"]


class UserChatLogEntry(BaseModel):
    """Single user prompt, AI answer, model, and MCP tools audit entry."""

    log_id: str
    user_id: str
    username: str | None = None
    conversation_id: str
    request_id: str
    question: str
    answer: str
    provider: str
    model: str
    tools_used: list[ToolExecutionRecord] = Field(default_factory=list)
    storage_backend: StorageBackend = "memory_fallback"
    created_at: str


class UserChatLogsResponse(BaseModel):
    """Per-user audit history returned to fastify-backend and the frontend drawer."""

    user_id: str
    storage_backend: StorageBackend
    logs: list[UserChatLogEntry] = Field(default_factory=list)


def summarize_question(messages: list[dict[str, str]]) -> str:
    """Extract the latest user prompt for Cassandra audit indexing."""
    for msg in reversed(messages):
        if msg.get("role") == "user" and msg.get("content"):
            return str(msg["content"])[:4000]
    return ""
