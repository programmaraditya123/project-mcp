"""Tests for Deepgram and ElevenLabs Voice Authentication with auto-fallback."""
from __future__ import annotations

import base64
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.modules.voice_auth.providers import FallbackVoiceProvider, create_voice_provider, normalize_audio_mime
from main import create_app


class FakeSTTProvider:
    def __init__(self, name: str, transcript: str = "", should_fail: bool = False) -> None:
        self.name = name
        self._transcript = transcript
        self._should_fail = should_fail

    async def transcribe(self, _audio_bytes: bytes, _mime_type: str) -> str:
        if self._should_fail:
            raise RuntimeError("Upstream error")
        return self._transcript


def _make_settings(deepgram: str = "", elevenlabs: str = "", voice_provider: str = "deepgram") -> Settings:
    return Settings(
        service_name="fastapi-microservice", environment="test", internal_service_secret="test-secret",
        llm_provider="krutrim", llm_model="gpt-oss-120b", krutrim_api_key="", krutrim_base_url="https://cloud.olakrutrim.com/v1",
        astra_api_endpoint="", astra_application_token="", astra_keyspace="project_mcp_logs",
        voice_provider=voice_provider, deepgram_api_key=deepgram, elevenlabs_api_key=elevenlabs, voice_match_threshold=0.72,
    )


def test_providers_use_deepgram_and_elevenlabs_only() -> None:
    app = create_app(_make_settings(deepgram="dg-key", elevenlabs="el-key", voice_provider="groq"))
    client = TestClient(app)
    headers = {"x-internal-secret": "test-secret"}

    providers = client.get("/internal/v1/voice/providers", headers=headers).json()
    assert [p["id"] for p in providers] == ["deepgram", "elevenlabs"]
    assert providers[0]["recommended"] is True
    assert providers[0]["configured"] is True
    assert providers[1]["configured"] is True
    assert create_voice_provider(_make_settings(deepgram="dg-key", voice_provider="groq")) is not None
    assert normalize_audio_mime("audio/webm;codecs=opus") == "audio/webm"


def test_fallback_provider_recovers_with_elevenlabs_and_verifies() -> None:
    app = create_app(_make_settings(deepgram="dg-key", elevenlabs="el-key"))
    app.state.voice_provider = FallbackVoiceProvider([
        FakeSTTProvider("deepgram:nova-3", should_fail=True),
        FakeSTTProvider("elevenlabs:scribe_v1", transcript="emerald orbit harbor signal"),
    ])
    client = TestClient(app)
    headers = {"x-internal-secret": "test-secret"}
    audio = base64.b64encode(b"fake-webm-audio-payload-bytes").decode("ascii")

    res = client.post("/internal/v1/voice/verify", headers=headers, json={"user_id": "u-1", "challenge_phrase": "emerald orbit harbor signal", "audio_base64": audio})
    assert res.status_code == 200
    body = res.json()
    assert body["verified"] is True
    assert body["provider"] == "elevenlabs:scribe_v1"

    app.state.voice_provider = FakeSTTProvider("deepgram:nova-3", transcript="wrong words spoken")
    bad = client.post("/internal/v1/voice/verify", headers=headers, json={"user_id": "u-1", "challenge_phrase": "emerald orbit harbor signal", "audio_base64": audio})
    assert bad.status_code == 200
    assert bad.json()["verified"] is False
