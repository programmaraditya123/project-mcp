"""Typed environment configuration for fastapi-microservice."""
from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    """Immutable runtime settings loaded from environment variables."""

    service_name: str
    environment: str
    internal_service_secret: str
    llm_provider: str
    llm_model: str
    krutrim_api_key: str
    krutrim_base_url: str
    astra_api_endpoint: str
    astra_application_token: str
    astra_keyspace: str
    voice_provider: str
    deepgram_api_key: str
    elevenlabs_api_key: str
    voice_match_threshold: float
    http_timeout_seconds: float = 20.0
    max_context_messages: int = 6

    @property
    def is_astra_configured(self) -> bool:
        """Return True when Astra DB / Cassandra HTTP credentials are present."""
        return bool(self.astra_api_endpoint and self.astra_application_token)

    @property
    def is_krutrim_configured(self) -> bool:
        """Return True when Krutrim LLM API key is configured."""
        return bool(self.krutrim_api_key)

    @property
    def is_voice_configured(self) -> bool:
        """Return True when Deepgram or ElevenLabs API key is present."""
        return bool(self.deepgram_api_key or self.elevenlabs_api_key)


def load_settings() -> Settings:
    """Load settings from current process environment with safe defaults."""
    raw_threshold = os.environ.get("VOICE_MATCH_THRESHOLD", "0.72")
    try:
        threshold = min(max(float(raw_threshold), 0.1), 1.0)
    except ValueError:
        threshold = 0.72

    return Settings(
        service_name=os.environ.get("SERVICE_NAME", "fastapi-microservice").strip(),
        environment=os.environ.get("ENVIRONMENT", "development").strip(),
        internal_service_secret=os.environ.get("INTERNAL_SERVICE_SECRET", "").strip(),
        llm_provider=os.environ.get("LLM_PROVIDER", "krutrim").strip().lower(),
        llm_model=os.environ.get("LLM_MODEL", "gpt-oss-120b").strip(),
        krutrim_api_key=os.environ.get("KRUTRIM_API_KEY", "").strip(),
        krutrim_base_url=os.environ.get("KRUTRIM_BASE_URL", "https://cloud.olakrutrim.com/v1").strip().rstrip("/"),
        astra_api_endpoint=os.environ.get("ASTRA_DB_API_ENDPOINT", "").strip().rstrip("/"),
        astra_application_token=os.environ.get("ASTRA_DB_APPLICATION_TOKEN", "").strip(),
        astra_keyspace=os.environ.get("ASTRA_DB_KEYSPACE", "project_mcp_logs").strip(),
        voice_provider=os.environ.get("VOICE_PROVIDER", "deepgram").strip().lower(),
        deepgram_api_key=os.environ.get("DEEPGRAM_API_KEY", "").strip(),
        elevenlabs_api_key=os.environ.get("ELEVENLABS_API_KEY", "").strip(),
        voice_match_threshold=threshold,
    )
