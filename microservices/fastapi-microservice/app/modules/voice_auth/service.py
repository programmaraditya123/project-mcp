"""Voice challenge, enrollment, and passphrase verification service."""
from __future__ import annotations

import base64
import difflib
import hashlib
import re
import secrets
import uuid

from app.modules.voice_auth.providers import BaseVoiceSTTProvider
from app.modules.voice_auth.schemas import VoiceChallengeResponse, VoiceEnrollRequest, VoiceEnrollResponse, VoiceVerifyRequest, VoiceVerifyResponse

CHALLENGE_WORDS = ("emerald", "orbit", "harbor", "signal", "silver", "canvas", "meadow", "vector")
NON_ALNUM = re.compile(r"[^a-z0-9\s]+")


def normalize_phrase(text: str) -> str:
    """Normalize transcript or challenge text before similarity comparison."""
    return " ".join(NON_ALNUM.sub(" ", text.lower()).split())


def compute_passphrase_score(expected: str, transcript: str) -> float:
    """Return normalized similarity ratio between 0.0 and 1.0."""
    return round(difflib.SequenceMatcher(None, normalize_phrase(expected), normalize_phrase(transcript)).ratio(), 3)


def compute_signature_hash(audio_bytes: bytes) -> str:
    """Compute SHA-256 hash placeholder until biometric ECAPA-TDNN embedding is added."""
    return hashlib.sha256(audio_bytes).hexdigest()[:32]


def generate_voice_challenge() -> VoiceChallengeResponse:
    """Generate a short randomized anti-replay passphrase."""
    words = [secrets.choice(CHALLENGE_WORDS) for _ in range(4)]
    return VoiceChallengeResponse(challenge_id=f"vc-{uuid.uuid4().hex[:10]}", phrase=" ".join(words))


def _decode_audio(audio_base64: str) -> bytes:
    try:
        raw = base64.b64decode(audio_base64)
    except Exception as exc:
        raise ValueError("Invalid base64 audio payload.") from exc
    if len(raw) < 16:
        raise ValueError("Recorded audio clip is empty or too short.")
    return raw


class VoiceAuthService:
    """Coordinates voice enrollment and verification with Deepgram/ElevenLabs."""

    def __init__(self, provider: BaseVoiceSTTProvider | None, threshold: float = 0.72) -> None:
        self._provider = provider
        self._threshold = threshold

    def _require_provider(self) -> BaseVoiceSTTProvider:
        if not self._provider:
            raise RuntimeError("No voice STT key configured. Set DEEPGRAM_API_KEY or ELEVENLABS_API_KEY.")
        return self._provider

    async def enroll(self, payload: VoiceEnrollRequest) -> VoiceEnrollResponse:
        provider = self._require_provider()
        audio_bytes = _decode_audio(payload.audio_base64)
        transcript = await provider.transcribe(audio_bytes, payload.mime_type)
        score = compute_passphrase_score(payload.challenge_phrase, transcript)
        return VoiceEnrollResponse(
            voice_profile_id=f"vp-{uuid.uuid4().hex[:12]}", user_id=payload.user_id,
            transcript=transcript, provider=provider.name, passphrase_score=score,
            signature_hash=compute_signature_hash(audio_bytes), enrolled=score >= self._threshold,
        )

    async def verify(self, payload: VoiceVerifyRequest) -> VoiceVerifyResponse:
        provider = self._require_provider()
        audio_bytes = _decode_audio(payload.audio_base64)
        transcript = await provider.transcribe(audio_bytes, payload.mime_type)
        passphrase_score = compute_passphrase_score(payload.challenge_phrase, transcript)
        speaker_score = 1.0 if not payload.expected_signature_hash else (1.0 if compute_signature_hash(audio_bytes) == payload.expected_signature_hash else 0.65)
        verified = passphrase_score >= self._threshold
        message = "Voice passphrase verified." if verified else "Spoken phrase did not match the challenge. Please try again."
        return VoiceVerifyResponse(verified=verified, transcript=transcript, passphrase_score=passphrase_score, speaker_score=speaker_score, provider=provider.name, message=message)
