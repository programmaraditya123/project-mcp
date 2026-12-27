"""Pluggable STT providers for voice auth using Deepgram Nova-3 and ElevenLabs Scribe."""
from __future__ import annotations

from typing import Protocol
import httpx

from app.core.config import Settings
from app.modules.voice_auth.schemas import VoiceProviderInfo


def normalize_audio_mime(mime_type: str) -> str:
    """Strip codec parameters (e.g. audio/webm;codecs=opus -> audio/webm)."""
    clean = mime_type.split(";", 1)[0].strip().lower()
    return clean if clean.startswith("audio/") else "audio/webm"


class BaseVoiceSTTProvider(Protocol):
    """Abstract STT interface so Deepgram and ElevenLabs can swap or fail over."""
    name: str
    async def transcribe(self, audio_bytes: bytes, mime_type: str) -> str: ...


class DeepgramNovaProvider:
    """Primary voice auth provider: Deepgram Nova-3 ($200 non-expiring free credit)."""
    def __init__(self, api_key: str, timeout: float = 20.0) -> None:
        self._key, self._timeout, self.name = api_key, timeout, "deepgram:nova-3"
    async def transcribe(self, audio_bytes: bytes, mime_type: str) -> str:
        clean_mime = normalize_audio_mime(mime_type)
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            res = await client.post("https://api.deepgram.com/v1/listen?model=nova-3&smart_format=false", headers={"Authorization": f"Token {self._key}", "Content-Type": clean_mime}, content=audio_bytes)
            res.raise_for_status()
            return str(res.json()["results"]["channels"][0]["alternatives"][0]["transcript"]).strip()

class ElevenLabsScribeProvider:
    """Secondary/fallback voice auth provider: ElevenLabs Scribe STT."""
    def __init__(self, api_key: str, timeout: float = 20.0) -> None:
        self._key, self._timeout, self.name = api_key, timeout, "elevenlabs:scribe_v1"
    async def transcribe(self, audio_bytes: bytes, mime_type: str) -> str:
        clean_mime = normalize_audio_mime(mime_type)
        ext = "wav" if "wav" in clean_mime else ("ogg" if "ogg" in clean_mime else "webm")
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            res = await client.post("https://api.elevenlabs.io/v1/speech-to-text", headers={"xi-api-key": self._key}, files={"file": (f"voice.{ext}", audio_bytes, clean_mime)}, data={"model_id": "scribe_v1"})
            res.raise_for_status()
            return str(res.json().get("text", "")).strip()


class FallbackVoiceProvider:
    """Tries the primary provider first and fails over to the secondary automatically."""

    def __init__(self, providers: list[BaseVoiceSTTProvider]) -> None:
        self._providers, self.name = providers, providers[0].name

    async def transcribe(self, audio_bytes: bytes, mime_type: str) -> str:
        last_error: Exception | None = None
        for provider in self._providers:
            try:
                transcript = await provider.transcribe(audio_bytes, mime_type)
                self.name = provider.name
                return transcript
            except Exception as exc:
                last_error = exc
        raise RuntimeError(f"All configured voice providers failed: {type(last_error).__name__}") from last_error


def list_voice_providers(settings: Settings) -> list[VoiceProviderInfo]:
    """Return supported Deepgram and ElevenLabs providers and config state."""
    return [
        VoiceProviderInfo(id="deepgram", name="Deepgram Nova-3", recommended=True, free_tier="$200 non-expiring free credit; ~$0.0043/min", env_key="DEEPGRAM_API_KEY", configured=bool(settings.deepgram_api_key)),
        VoiceProviderInfo(id="elevenlabs", name="ElevenLabs Scribe", recommended=False, free_tier="10,000 credits/mo (fallback ready)", env_key="ELEVENLABS_API_KEY", configured=bool(settings.elevenlabs_api_key)),
    ]


def create_voice_provider(settings: Settings) -> BaseVoiceSTTProvider | None:
    """Build primary + automatic fallback chain using Deepgram and ElevenLabs only."""
    chain: list[BaseVoiceSTTProvider] = []
    if settings.deepgram_api_key: chain.append(DeepgramNovaProvider(settings.deepgram_api_key, settings.http_timeout_seconds))
    if settings.elevenlabs_api_key: chain.append(ElevenLabsScribeProvider(settings.elevenlabs_api_key, settings.http_timeout_seconds))
    if settings.voice_provider == "elevenlabs" and len(chain) == 2: chain.reverse()
    return FallbackVoiceProvider(chain) if chain else None
