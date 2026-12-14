"""Astra DB HTTP Data API helpers for separate conversations and messages collections."""
from __future__ import annotations

import logging
from typing import Any
import httpx

from app.core.config import Settings
from app.schemas.conversations import ConversationMessageRecord, ConversationRecord

logger = logging.getLogger("fastapi-microservice.astra.conversations")
_ENSURED: set[str] = set()


async def _post_astra(client: httpx.AsyncClient, settings: Settings, path: str, body: dict[str, Any]) -> dict[str, Any] | None:
    url = f"{settings.astra_db_api_endpoint}/api/json/v1/{settings.astra_db_keyspace}{path}"
    headers = {"Token": settings.astra_db_application_token, "Content-Type": "application/json"}
    try:
        resp = await client.post(url, json=body, headers=headers, timeout=5.0)
        return resp.json() if resp.status_code == 200 else None
    except Exception as exc:
        logger.warning("Astra Data API request failed (%s): %s", path or "root", exc)
        return None


async def _ensure(client: httpx.AsyncClient, settings: Settings, collection: str) -> None:
    key = f"{settings.astra_db_api_endpoint}:{settings.astra_db_keyspace}:{collection}"
    if key in _ENSURED:
        return
    if await _post_astra(client, settings, "", {"createCollection": {"name": collection}}) is not None:
        _ENSURED.add(key)


async def upsert_astra_conversation(client: httpx.AsyncClient, settings: Settings, conv: ConversationRecord) -> bool:
    """Upsert one ConversationRecord into the Astra DB conversations collection."""
    await _ensure(client, settings, "conversations")
    body = {"findOneAndUpdate": {"filter": {"user_id": conv.user_id, "conversation_id": conv.conversation_id}, "update": {"$set": conv.model_dump()}, "options": {"upsert": True}}}
    return (await _post_astra(client, settings, "/conversations", body)) is not None


async def insert_astra_messages(client: httpx.AsyncClient, settings: Settings, msgs: list[ConversationMessageRecord]) -> bool:
    """Insert ordered ConversationMessageRecord items into Astra DB conversation_messages."""
    if not msgs:
        return True
    await _ensure(client, settings, "conversation_messages")
    return (await _post_astra(client, settings, "/conversation_messages", {"insertMany": {"documents": [m.model_dump() for m in msgs]}})) is not None


async def query_astra_conversations(client: httpx.AsyncClient, settings: Settings, user_id: str, limit: int) -> list[ConversationRecord] | None:
    """Fetch user conversations ordered by updated_at descending from Astra DB."""
    await _ensure(client, settings, "conversations")
    data = await _post_astra(client, settings, "/conversations", {"find": {"filter": {"user_id": user_id}, "sort": {"updated_at": -1}, "options": {"limit": limit}}})
    if data is None:
        return None
    return [ConversationRecord.model_validate(d) for d in (data.get("data") or {}).get("documents") or []]


async def query_astra_messages(client: httpx.AsyncClient, settings: Settings, user_id: str, conversation_id: str) -> tuple[ConversationRecord | None, list[ConversationMessageRecord]] | None:
    """Fetch one conversation and its ordered messages from Astra DB."""
    await _ensure(client, settings, "conversations")
    await _ensure(client, settings, "conversation_messages")
    c_data = await _post_astra(client, settings, "/conversations", {"findOne": {"filter": {"user_id": user_id, "conversation_id": conversation_id}}})
    m_data = await _post_astra(client, settings, "/conversation_messages", {"find": {"filter": {"user_id": user_id, "conversation_id": conversation_id}, "sort": {"sequence": 1}, "options": {"limit": 200}}})
    if c_data is None or m_data is None:
        return None
    c_doc = (c_data.get("data") or {}).get("document")
    m_docs = (m_data.get("data") or {}).get("documents") or []
    return (ConversationRecord.model_validate(c_doc) if c_doc else None, [ConversationMessageRecord.model_validate(d) for d in m_docs])


async def delete_astra_conversation(client: httpx.AsyncClient, settings: Settings, user_id: str, conversation_id: str) -> None:
    """Delete one conversation and all of its stored messages from Astra DB."""
    filt = {"user_id": user_id, "conversation_id": conversation_id}
    await _post_astra(client, settings, "/conversations", {"deleteOne": {"filter": filt}})
    await _post_astra(client, settings, "/conversation_messages", {"deleteMany": {"filter": filt}})
