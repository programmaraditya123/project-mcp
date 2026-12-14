"""Direct Cassandra / Astra DB user chat & tool logger with graceful fallback."""
from __future__ import annotations

from collections import defaultdict, deque
from datetime import datetime, timezone
import uuid
import httpx

from app.core.config import Settings
from app.logs.astra_client import insert_astra_log, query_astra_logs
from app.schemas.chat import ToolExecutionRecord
from app.schemas.logs import StorageBackend, UserChatLogEntry, UserChatLogsResponse

MAX_FALLBACK_PER_USER = 50


class CassandraChatLogger:
    """Persists per-user chat Q&A and MCP tool traces to Astra DB, Cassandra, or memory."""

    def __init__(self, client: httpx.AsyncClient, settings: Settings) -> None:
        self._client = client
        self._settings = settings
        self._memory: dict[str, deque[UserChatLogEntry]] = defaultdict(
            lambda: deque(maxlen=MAX_FALLBACK_PER_USER)
        )

    @property
    def backend(self) -> StorageBackend:
        """Identify active persistence backend based on configured credentials."""
        if self._settings.astra_db_api_endpoint and self._settings.astra_db_application_token:
            return "astra_db"
        if self._settings.cassandra_hosts:
            return "cassandra"
        return "memory_fallback"

    async def record_turn(
        self,
        *,
        user_id: str,
        username: str | None,
        conversation_id: str,
        request_id: str,
        question: str,
        answer: str,
        provider: str,
        model: str,
        tools_used: list[ToolExecutionRecord],
    ) -> UserChatLogEntry:
        """Write one completed user Q&A + tool trace entry to Cassandra or fallback."""
        entry = UserChatLogEntry(
            log_id=str(uuid.uuid4()),
            user_id=user_id,
            username=username,
            conversation_id=conversation_id,
            request_id=request_id,
            question=question[:4000],
            answer=answer[:12000],
            provider=provider,
            model=model,
            tools_used=tools_used,
            storage_backend=self.backend,
            created_at=datetime.now(timezone.utc).isoformat(),
        )
        self._memory[user_id].appendleft(entry)
        if self.backend == "astra_db":
            await insert_astra_log(self._client, self._settings, entry)
        return entry

    async def list_user_logs(self, user_id: str, limit: int = 25) -> UserChatLogsResponse:
        """Fetch recent chat Q&A and tool audit logs for a single user."""
        if self.backend == "astra_db":
            remote = await query_astra_logs(self._client, self._settings, user_id, limit)
            if remote is not None:
                return UserChatLogsResponse(user_id=user_id, storage_backend="astra_db", logs=remote)
        cached = list(self._memory.get(user_id, ()))[:limit]
        return UserChatLogsResponse(user_id=user_id, storage_backend=self.backend, logs=cached)
