"""Pydantic schemas for the pluggable Voice Authentication module."""
from __future__ import annotations

from pydantic import BaseModel, Field


class VoiceProviderInfo(BaseModel):
    """Information about supported free-tier / paid STT voice providers."""

    id: str
    name: str
    recommended: bool
    free_tier: str
    env_key: str
    configured: bool


class VoiceChallengeResponse(BaseModel):
    """Short-lived anti-replay passphrase challenge."""

    challenge_id: str
    phrase: str
    expires_in_seconds: int = 120


class VoiceEnrollRequest(BaseModel):
    """Payload to enroll a user's voice profile."""

    user_id: str = Field(min_length=1, max_length=128)
    challenge_phrase: str = Field(min_length=5, max_length=200)
    audio_base64: str = Field(min_length=16)
    mime_type: str = Field(default="audio/webm", max_length=64)


class VoiceEnrollResponse(BaseModel):
    """Enrollment confirmation with anonymized acoustic signature metadata."""

    voice_profile_id: str
    user_id: str
    transcript: str
    provider: str
    passphrase_score: float
    signature_hash: str
    enrolled: bool


class VoiceVerifyRequest(BaseModel):
    """Payload to verify a user's voice challenge."""

    user_id: str = Field(min_length=1, max_length=128)
    challenge_phrase: str = Field(min_length=5, max_length=200)
    audio_base64: str = Field(min_length=16)
    mime_type: str = Field(default="audio/webm", max_length=64)
    expected_signature_hash: str | None = None


class VoiceVerifyResponse(BaseModel):
    """Verification decision combining passphrase match and acoustic signature."""

    verified: bool
    transcript: str
    passphrase_score: float
    speaker_score: float
    provider: str
    message: str
