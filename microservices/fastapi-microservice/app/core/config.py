"""Runtime settings and Catalyst AppSail port resolution for fastapi-microservice."""
from __future__ import annotations

import os
from functools import lru_cache
from pydantic import BaseModel, Field


class Settings(BaseModel):
    """Validated service configuration loaded from environment variables."""

    service_name: str = Field(default="fastapi-microservice")
    environment: str = Field(default="development")
    llm_provider: str = Field(default="krutrim")
    llm_model: str = Field(default="gpt-oss-120b")
    krutrim_api_key: str = Field(default="")
    krutrim_base_url: str = Field(default="https://cloud.olakrutrim.com/v1")
    internal_service_secret: str = Field(default="dev-internal-secret")
    astra_db_api_endpoint: str = Field(default="")
    astra_db_application_token: str = Field(default="")
    astra_db_keyspace: str = Field(default="project_mcp_logs")
    cassandra_hosts: str = Field(default="")
    cassandra_keyspace: str = Field(default="project_mcp_logs")
    request_timeout_s: float = Field(default=90.0)
    max_tokens: int = Field(default=4096)
    log_level: str = Field(default="info")


def resolve_listen_port() -> int:
    """Resolve listening port preferring X_ZOHO_CATALYST_LISTEN_PORT over PORT."""
    raw_port = os.environ.get("X_ZOHO_CATALYST_LISTEN_PORT") or os.environ.get("PORT") or "8000"
    try:
        port = int(raw_port)
    except ValueError as exc:
        raise RuntimeError("Listening port must be an integer between 1 and 65535") from exc
    if not 1 <= port <= 65535:
        raise RuntimeError("Listening port must be between 1 and 65535")
    return port


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached Settings instance populated from process environment."""
    return Settings(
        service_name=os.environ.get("SERVICE_NAME", "fastapi-microservice"),
        environment=os.environ.get("ENVIRONMENT", "development"),
        llm_provider=os.environ.get("LLM_PROVIDER", "krutrim"),
        llm_model=os.environ.get("LLM_MODEL", "gpt-oss-120b"),
        krutrim_api_key=os.environ.get("KRUTRIM_API_KEY", ""),
        krutrim_base_url=os.environ.get("KRUTRIM_BASE_URL", "https://cloud.olakrutrim.com/v1").rstrip("/"),
        internal_service_secret=os.environ.get("INTERNAL_SERVICE_SECRET", "dev-internal-secret"),
        astra_db_api_endpoint=os.environ.get("ASTRA_DB_API_ENDPOINT", "").rstrip("/"),
        astra_db_application_token=os.environ.get("ASTRA_DB_APPLICATION_TOKEN", ""),
        astra_db_keyspace=os.environ.get("ASTRA_DB_KEYSPACE", "project_mcp_logs"),
        cassandra_hosts=os.environ.get("CASSANDRA_HOSTS", ""),
        cassandra_keyspace=os.environ.get("CASSANDRA_KEYSPACE", "project_mcp_logs"),
        request_timeout_s=float(os.environ.get("LLM_REQUEST_TIMEOUT_S", "90.0")),
        max_tokens=int(os.environ.get("LLM_MAX_TOKENS", "4096")),
        log_level=os.environ.get("LOG_LEVEL", "info"),
    )
