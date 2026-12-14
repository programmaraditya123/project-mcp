"""Separate Cassandra/Astra conversation & message history store (distinct from audit logs)."""
from __future__ import annotations

from collections import defaultdict
import httpx

from app.core.config import Settings
from app.logs.astra_conversations import (
    delete_astra_conversation, insert_astra_messages, query_astra_conversations,
    query_astra_messages, upsert_astra_conversation,
)
from app.schemas.chat import ToolExecutionRecord
from app.schemas.conversations import (
    ConversationDetailResponse, ConversationMessageRecord, ConversationRecord,
    ConversationsListResponse, build_turn_records,
)
from app.schemas.logs import StorageBackend


class CassandraConversationStore:
    """Persists each conversation and its ordered messages separately in Astra DB / Cassandra."""

    def __init__(self, client: httpx.AsyncClient, settings: Settings) -> None:
        self._client, self._settings = client, settings
        self._convs: dict[str, dict[str, ConversationRecord]] = defaultdict(dict)
        self._msgs: dict[str, dict[str, list[ConversationMessageRecord]]] = defaultdict(lambda: defaultdict(list))

    @property
    def backend(self) -> StorageBackend:
        if self._settings.astra_db_api_endpoint and self._settings.astra_db_application_token:
            return "astra_db"
        return "cassandra" if self._settings.cassandra_hosts else "memory_fallback"

    async def record_turn(self, *, user_id: str, conversation_id: str, question: str, answer: str, provider: str, model: str, tools_used: list[ToolExecutionRecord]) -> ConversationRecord:
        existing = self._convs[user_id].get(conversation_id)
        if existing is None and self.backend == "astra_db":
            remote = await query_astra_messages(self._client, self._settings, user_id, conversation_id)
            existing = remote[0] if remote and remote[0] else None
        count = existing.message_count if existing else len(self._msgs[user_id][conversation_id])
        conv, msgs = build_turn_records(user_id=user_id, conversation_id=conversation_id, existing=existing, count=count, question=question, answer=answer, provider=provider, model=model, tools_used=tools_used)
        self._convs[user_id][conversation_id] = conv
        self._msgs[user_id][conversation_id].extend(msgs)
        if self.backend == "astra_db":
            await upsert_astra_conversation(self._client, self._settings, conv)
            await insert_astra_messages(self._client, self._settings, msgs)
        return conv

    async def list_conversations(self, user_id: str, limit: int = 50) -> ConversationsListResponse:
        items = (await query_astra_conversations(self._client, self._settings, user_id, limit)) if self.backend == "astra_db" else None
        ordered = sorted(items if items is not None else list(self._convs.get(user_id, {}).values()), key=lambda c: (c.pinned, c.updated_at), reverse=True)[:limit]
        return ConversationsListResponse(user_id=user_id, storage_backend=self.backend, conversations=ordered)

    async def get_conversation(self, user_id: str, conversation_id: str) -> ConversationDetailResponse | None:
        if self.backend == "astra_db":
            remote = await query_astra_messages(self._client, self._settings, user_id, conversation_id)
            if remote and remote[0]:
                return ConversationDetailResponse(conversation=remote[0], messages=sorted(remote[1], key=lambda m: m.sequence), storage_backend="astra_db")
        conv = self._convs.get(user_id, {}).get(conversation_id)
        return ConversationDetailResponse(conversation=conv, messages=sorted(self._msgs[user_id].get(conversation_id, []), key=lambda m: m.sequence), storage_backend=self.backend) if conv else None

    async def update_conversation(self, user_id: str, conversation_id: str, *, title: str | None = None, pinned: bool | None = None) -> ConversationRecord | None:
        detail = await self.get_conversation(user_id, conversation_id)
        if not detail:
            return None
        conv = detail.conversation.model_copy(update={k: v for k, v in {"title": title, "pinned": pinned}.items() if v is not None})
        self._convs[user_id][conversation_id] = conv
        if self.backend == "astra_db":
            await upsert_astra_conversation(self._client, self._settings, conv)
        return conv

    async def delete_conversation(self, user_id: str, conversation_id: str) -> bool:
        self._convs.get(user_id, {}).pop(conversation_id, None)
        self._msgs.get(user_id, {}).pop(conversation_id, None)
        if self.backend == "astra_db":
            await delete_astra_conversation(self._client, self._settings, user_id, conversation_id)
        return True
