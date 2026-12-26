"""High-throughput Astra DB / Cassandra chat persistence store."""
from __future__ import annotations

import asyncio
from typing import Any, Protocol
import httpx

from app.core.config import Settings

MESSAGES_COLLECTION = "chat_messages"
CONVERSATIONS_COLLECTION = "chat_conversations"


class ChatStore(Protocol):
    """Abstract storage contract for append-only high-throughput chat writes."""

    async def append_batch(self, messages: list[dict[str, Any]], conversation: dict[str, Any]) -> None: ...
    async def list_conversations(self, user_id: str, limit: int = 30) -> list[dict[str, Any]]: ...
    async def list_messages(self, user_id: str, conversation_id: str, limit: int = 50) -> list[dict[str, Any]]: ...


class InMemoryChatStore:
    """Fast fallback store used when Astra DB credentials are absent or in tests."""

    def __init__(self) -> None:
        self._messages: list[dict[str, Any]] = []
        self._conversations: dict[tuple[str, str], dict[str, Any]] = {}

    async def append_batch(self, messages: list[dict[str, Any]], conversation: dict[str, Any]) -> None:
        self._messages.extend(messages)
        key = (str(conversation["user_id"]), str(conversation["conversation_id"]))
        self._conversations[key] = conversation

    async def list_conversations(self, user_id: str, limit: int = 30) -> list[dict[str, Any]]:
        items = [c for (uid, _), c in self._conversations.items() if uid == user_id]
        return sorted(items, key=lambda item: str(item.get("updated_at", "")), reverse=True)[:limit]

    async def list_messages(self, user_id: str, conversation_id: str, limit: int = 50) -> list[dict[str, Any]]:
        matched = [m for m in self._messages if m.get("user_id") == user_id and m.get("conversation_id") == conversation_id]
        return matched[-limit:]


class AstraChatStore:
    """Async DataStax Astra DB (Cassandra) Data API writer using batched HTTP calls."""

    def __init__(self, settings: Settings) -> None:
        self._base = f"{settings.astra_api_endpoint}/api/json/v1/{settings.astra_keyspace}"
        self._headers = {"Token": settings.astra_application_token, "Content-Type": "application/json"}
        self._timeout = settings.http_timeout_seconds

    async def _post(self, path: str, body: dict[str, Any]) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            res = await client.post(f"{self._base}{path}", headers=self._headers, json=body)
            res.raise_for_status()
            return res.json()

    async def append_batch(self, messages: list[dict[str, Any]], conversation: dict[str, Any]) -> None:
        conv_filter = {"user_id": conversation["user_id"], "conversation_id": conversation["conversation_id"]}
        await asyncio.gather(
            self._post(f"/{MESSAGES_COLLECTION}", {"insertMany": {"documents": messages}}),
            self._post(f"/{CONVERSATIONS_COLLECTION}", {"findOneAndUpdate": {"filter": conv_filter, "update": {"$set": conversation}, "options": {"upsert": True}}}),
        )

    async def list_conversations(self, user_id: str, limit: int = 30) -> list[dict[str, Any]]:
        data = await self._post(f"/{CONVERSATIONS_COLLECTION}", {"find": {"filter": {"user_id": user_id}, "sort": {"updated_at": -1}, "options": {"limit": limit}}})
        return list(data.get("data", {}).get("documents", []))

    async def list_messages(self, user_id: str, conversation_id: str, limit: int = 50) -> list[dict[str, Any]]:
        flt = {"user_id": user_id, "conversation_id": conversation_id}
        data = await self._post(f"/{MESSAGES_COLLECTION}", {"find": {"filter": flt, "sort": {"created_at": 1}, "options": {"limit": limit}}})
        return list(data.get("data", {}).get("documents", []))


def create_chat_store(settings: Settings) -> ChatStore:
    """Select Astra DB / Cassandra store when configured, else in-memory fallback."""
    return AstraChatStore(settings) if settings.is_astra_configured else InMemoryChatStore()
