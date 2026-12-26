"""Pydantic schemas for Cassandra-backed chat conversations."""
from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

from app.modules.gateway.schemas import IntentType, ToolInvocation

MessageRole = Literal["user", "assistant", "system"]


class ChatSendRequest(BaseModel):
    """Inbound chat message routed through the gateway and saved to Cassandra."""

    user_id: str = Field(min_length=1, max_length=128)
    conversation_id: str | None = Field(default=None, max_length=128)
    message: str = Field(min_length=1, max_length=8000)
    attachments: list[str] = Field(default_factory=list)


class ChatMessageRecord(BaseModel):
    """Persisted message document written to Cassandra / Astra DB."""

    message_id: str
    conversation_id: str
    user_id: str
    role: MessageRole
    content: str
    intent: IntentType = "chat"
    tokens_used: int = 0
    tool_id: str | None = None
    created_at: str


class ConversationSummary(BaseModel):
    """Compact conversation listing item stored in Cassandra / Astra DB."""

    conversation_id: str
    user_id: str
    title: str
    last_message_preview: str
    updated_at: str


class ChatSendResponse(BaseModel):
    """Unified reply from the chat service including gateway tool directives."""

    conversation_id: str
    user_message: ChatMessageRecord
    assistant_message: ChatMessageRecord
    intent: IntentType
    skip_llm: bool
    tokens_used: int
    estimated_tokens_saved: int
    provider: str
    tool_invocation: ToolInvocation | None = None
    storage_backend: str


class ChatHistoryResponse(BaseModel):
    """Paginated message history for one conversation."""

    conversation_id: str
    messages: list[ChatMessageRecord]
