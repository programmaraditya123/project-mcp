"""Pluggable STT providers for voice authentication (Groq Whisper, Deepgram, ElevenLabs)."""
from __future__ import annotations

from typing import Protocol
import httpx

from app.core.config import Settings
from app.modules.voice_auth.schemas import VoiceProviderInfo


class BaseVoiceSTTProvider(Protocol):
    """Abstract STT interface so voice AI vendors can be swapped via env."""
    name: str
    async def transcribe(self, audio_bytes: bytes, mime_type: str) -> str: ...


class GroqWhisperProvider:
    """Best free-tier option: GroqCloud Whisper Large v3 Turbo."""

    def __init__(self, settings: Settings) -> None:
        self._key, self._model, self._timeout = settings.groq_api_key, settings.groq_whisper_model, settings.http_timeout_seconds
        self.name = f"groq:{self._model}"

    async def transcribe(self, audio_bytes: bytes, mime_type: str) -> str:
        ext = "webm" if "webm" in mime_type else "wav"
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            res = await client.post(
                "https://api.groq.com/openai/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {self._key}"},
                files={"file": (f"voice.{ext}", audio_bytes, mime_type)},
                data={"model": self._model, "response_format": "json"},
            )
            res.raise_for_status()
            return str(res.json().get("text", "")).strip()


class DeepgramNovaProvider:
    """Alternative with $200 non-expiring free credit: Deepgram Nova-3."""

    def __init__(self, settings: Settings) -> None:
        self._key, self._timeout, self.name = settings.deepgram_api_key, settings.http_timeout_seconds, "deepgram:nova-3"

    async def transcribe(self, audio_bytes: bytes, mime_type: str) -> str:
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            res = await client.post(
                "https://api.deepgram.com/v1/listen?model=nova-3",
                headers={"Authorization": f"Token {self._key}", "Content-Type": mime_type},
                content=audio_bytes,
            )
            res.raise_for_status()
            return str(res.json()["results"]["channels"][0]["alternatives"][0]["transcript"]).strip()


class ElevenLabsScribeProvider:
    """Optional ElevenLabs Scribe STT adapter."""

    def __init__(self, settings: Settings) -> None:
        self._key, self._timeout, self.name = settings.elevenlabs_api_key, settings.http_timeout_seconds, "elevenlabs:scribe_v1"

    async def transcribe(self, audio_bytes: bytes, mime_type: str) -> str:
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            res = await client.post("https://api.elevenlabs.io/v1/speech-to-text", headers={"xi-api-key": self._key}, files={"file": ("voice.webm", audio_bytes, mime_type)}, data={"model_id": "scribe_v1"})
            res.raise_for_status()
            return str(res.json().get("text", "")).strip()


def list_voice_providers(settings: Settings) -> list[VoiceProviderInfo]:
    """Return supported voice STT providers and whether each env key is configured."""
    return [
        VoiceProviderInfo(id="groq", name="Groq Whisper (Large v3 Turbo)", recommended=True, free_tier="10 RPM / 100 RPD free; ~$0.04/hr paid", env_key="GROQ_API_KEY", configured=bool(settings.groq_api_key)),
        VoiceProviderInfo(id="deepgram", name="Deepgram Nova-3", recommended=False, free_tier="$200 non-expiring free credit; ~$0.0043/min", env_key="DEEPGRAM_API_KEY", configured=bool(settings.deepgram_api_key)),
        VoiceProviderInfo(id="elevenlabs", name="ElevenLabs Scribe", recommended=False, free_tier="10,000 credits/mo non-commercial", env_key="ELEVENLABS_API_KEY", configured=bool(settings.elevenlabs_api_key)),
    ]


def create_voice_provider(settings: Settings) -> BaseVoiceSTTProvider | None:
    """Instantiate the configured voice STT provider when its API key is present."""
    if settings.voice_provider == "deepgram" and settings.deepgram_api_key: return DeepgramNovaProvider(settings)
    if settings.voice_provider == "elevenlabs" and settings.elevenlabs_api_key: return ElevenLabsScribeProvider(settings)
    return GroqWhisperProvider(settings) if settings.groq_api_key else None
