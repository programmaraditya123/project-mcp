"""Pydantic v2 schemas for separate Cassandra/Astra conversation history persistence."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal
import uuid
from pydantic import BaseModel, Field

from app.schemas.chat import ToolExecutionRecord
from app.schemas.logs import StorageBackend


class ConversationRecord(BaseModel):
    """Metadata for one persisted chat thread stored separately from audit logs."""
    conversation_id: str
    user_id: str
    title: str
    pinned: bool = False
    provider: str = "krutrim"
    model: str = "gpt-oss-120b"
    message_count: int = 0
    last_message_preview: str = ""
    created_at: str
    updated_at: str


class ConversationMessageRecord(BaseModel):
    """Single user or assistant message belonging to a stored conversation."""
    message_id: str
    conversation_id: str
    user_id: str
    role: Literal["user", "assistant"]
    content: str
    provider: str | None = None
    model: str | None = None
    tool_traces: list[ToolExecutionRecord] = Field(default_factory=list)
    sequence: int
    created_at: str


class ConversationsListResponse(BaseModel):
    user_id: str
    storage_backend: StorageBackend
    conversations: list[ConversationRecord] = Field(default_factory=list)


class ConversationDetailResponse(BaseModel):
    conversation: ConversationRecord
    messages: list[ConversationMessageRecord] = Field(default_factory=list)
    storage_backend: StorageBackend


class ConversationUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=140)
    pinned: bool | None = None


class ConversationMutationResponse(BaseModel):
    conversation: ConversationRecord
    storage_backend: StorageBackend


class DeleteConversationResponse(BaseModel):
    deleted: bool
    conversation_id: str


def build_turn_records(*, user_id: str, conversation_id: str, existing: ConversationRecord | None, count: int, question: str, answer: str, provider: str, model: str, tools_used: list[ToolExecutionRecord]) -> tuple[ConversationRecord, list[ConversationMessageRecord]]:
    """Build updated conversation metadata and ordered user/assistant message records."""
    now = datetime.now(timezone.utc).isoformat()
    clean = " ".join(question.split()).strip()
    title = existing.title if existing else ("New conversation" if not clean else (clean if len(clean) <= 64 else f"{clean[:61].rstrip()}..."))
    conv = ConversationRecord(conversation_id=conversation_id, user_id=user_id, title=title, pinned=existing.pinned if existing else False, provider=provider, model=model, message_count=count + 2, last_message_preview=(answer or question)[:160], created_at=existing.created_at if existing else now, updated_at=now)
    msgs = [
        ConversationMessageRecord(message_id=str(uuid.uuid4()), conversation_id=conversation_id, user_id=user_id, role="user", content=question[:8000], sequence=count + 1, created_at=now),
        ConversationMessageRecord(message_id=str(uuid.uuid4()), conversation_id=conversation_id, user_id=user_id, role="assistant", content=answer[:20000], provider=provider, model=model, tool_traces=tools_used, sequence=count + 2, created_at=now),
    ]
    return conv, msgs
