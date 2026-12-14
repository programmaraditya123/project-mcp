"""DataStax Astra DB HTTP Data API helpers for serverless Cassandra logs."""
from __future__ import annotations

import logging
import httpx

from app.core.config import Settings
from app.schemas.logs import UserChatLogEntry

logger = logging.getLogger("fastapi-microservice.astra")


def _collection_url(settings: Settings) -> str:
    """Build Astra Data API URL for the user_chat_logs collection."""
    return f"{settings.astra_db_api_endpoint}/api/json/v1/{settings.astra_db_keyspace}/user_chat_logs"


def _auth_headers(settings: Settings) -> dict[str, str]:
    """Return Astra DB application token headers."""
    return {
        "Token": settings.astra_db_application_token,
        "Content-Type": "application/json",
    }


async def insert_astra_log(
    client: httpx.AsyncClient,
    settings: Settings,
    entry: UserChatLogEntry,
) -> bool:
    """Persist one UserChatLogEntry into Astra DB Data API."""
    try:
        resp = await client.post(
            _collection_url(settings),
            json={"insertOne": {"document": entry.model_dump()}},
            headers=_auth_headers(settings),
            timeout=5.0,
        )
        return resp.status_code == 200
    except httpx.HTTPError as exc:
        logger.warning("Astra DB write failed; retained in fallback buffer: %s", exc)
        return False


async def query_astra_logs(
    client: httpx.AsyncClient,
    settings: Settings,
    user_id: str,
    limit: int,
) -> list[UserChatLogEntry] | None:
    """Query recent chat Q&A and tool logs for a user from Astra DB."""
    body = {"find": {"filter": {"user_id": user_id}, "sort": {"created_at": -1}, "options": {"limit": limit}}}
    try:
        resp = await client.post(_collection_url(settings), json=body, headers=_auth_headers(settings), timeout=5.0)
        if resp.status_code != 200:
            return None
        docs = (resp.json().get("data") or {}).get("documents") or []
        return [UserChatLogEntry.model_validate(doc) for doc in docs]
    except Exception as exc:
        logger.warning("Astra DB read failed; using fallback buffer: %s", exc)
        return None
