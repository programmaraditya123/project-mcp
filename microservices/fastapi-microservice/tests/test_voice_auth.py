"""Tests for the pluggable Voice Authentication module."""
from __future__ import annotations

import base64
from fastapi.testclient import TestClient

from app.core.config import Settings
from main import create_app


class FakeSTTProvider:
    name = "groq:whisper-large-v3-turbo"

    def __init__(self, transcript: str) -> None:
        self._transcript = transcript

    async def transcribe(self, _audio_bytes: bytes, _mime_type: str) -> str:
        return self._transcript


def _make_settings() -> Settings:
    return Settings(
        service_name="fastapi-microservice", environment="test", internal_service_secret="test-secret",
        llm_provider="krutrim", llm_model="gpt-oss-120b", krutrim_api_key="", krutrim_base_url="https://cloud.olakrutrim.com/v1",
        astra_api_endpoint="", astra_application_token="", astra_keyspace="project_mcp_logs",
        voice_provider="groq", groq_api_key="", groq_whisper_model="whisper-large-v3-turbo",
        deepgram_api_key="", elevenlabs_api_key="", voice_match_threshold=0.72,
    )


def test_providers_recommend_groq_whisper_and_issue_challenge() -> None:
    app = create_app(_make_settings())
    client = TestClient(app)
    headers = {"x-internal-secret": "test-secret"}

    providers = client.get("/internal/v1/voice/providers", headers=headers)
    assert providers.status_code == 200
    groq = next(p for p in providers.json() if p["id"] == "groq")
    assert groq["recommended"] is True

    challenge = client.post("/internal/v1/voice/challenge", headers=headers)
    assert challenge.status_code == 200
    assert len(challenge.json()["phrase"].split()) == 4


def test_voice_enroll_and_verify_passphrase_match() -> None:
    app = create_app(_make_settings())
    app.state.voice_provider = FakeSTTProvider("emerald orbit harbor signal")
    client = TestClient(app)
    headers = {"x-internal-secret": "test-secret"}
    audio = base64.b64encode(b"fake-webm-audio-payload").decode("ascii")

    enroll = client.post(
        "/internal/v1/voice/enroll",
        headers=headers,
        json={"user_id": "u-1", "challenge_phrase": "emerald orbit harbor signal", "audio_base64": audio},
    )
    assert enroll.status_code == 200
    assert enroll.json()["enrolled"] is True

    ok = client.post(
        "/internal/v1/voice/verify",
        headers=headers,
        json={"user_id": "u-1", "challenge_phrase": "emerald orbit harbor signal", "audio_base64": audio},
    )
    assert ok.status_code == 200
    assert ok.json()["verified"] is True

    app.state.voice_provider = FakeSTTProvider("completely different words")
    bad = client.post(
        "/internal/v1/voice/verify",
        headers=headers,
        json={"user_id": "u-1", "challenge_phrase": "emerald orbit harbor signal", "audio_base64": audio},
    )
    assert bad.status_code == 200
    assert bad.json()["verified"] is False
