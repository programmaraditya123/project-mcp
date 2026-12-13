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
    internal_service_secret: str = Field(default="dev-internal-secret")
    log_level: str = Field(default="info")


def resolve_listen_port() -> int:
    """Resolve listening port preferring X_ZOHO_CATALYST_LISTEN_PORT over PORT."""
    raw_port = (
        os.environ.get("X_ZOHO_CATALYST_LISTEN_PORT")
        or os.environ.get("PORT")
        or "8000"
    )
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
        internal_service_secret=os.environ.get(
            "INTERNAL_SERVICE_SECRET", "dev-internal-secret"
        ),
        log_level=os.environ.get("LOG_LEVEL", "info"),
    )
