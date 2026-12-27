"""Internal HTTP routes for the Deepgram / ElevenLabs Voice Authentication module."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.security import verify_internal_secret
from app.modules.voice_auth.providers import list_voice_providers
from app.modules.voice_auth.schemas import (
    VoiceChallengeResponse,
    VoiceEnrollRequest,
    VoiceEnrollResponse,
    VoiceProviderInfo,
    VoiceVerifyRequest,
    VoiceVerifyResponse,
)
from app.modules.voice_auth.service import VoiceAuthService, generate_voice_challenge

router = APIRouter(
    prefix="/internal/v1/voice",
    tags=["voice-auth"],
    dependencies=[Depends(verify_internal_secret)],
)


def _get_service(request: Request) -> VoiceAuthService:
    return VoiceAuthService(
        provider=request.app.state.voice_provider,
        threshold=request.app.state.settings.voice_match_threshold,
    )


@router.get("/providers", response_model=list[VoiceProviderInfo])
async def get_providers(request: Request) -> list[VoiceProviderInfo]:
    """List supported Deepgram and ElevenLabs STT providers and config status."""
    return list_voice_providers(request.app.state.settings)


@router.post("/challenge", response_model=VoiceChallengeResponse)
async def create_challenge() -> VoiceChallengeResponse:
    """Issue a short anti-replay spoken passphrase challenge."""
    return generate_voice_challenge()


@router.post("/enroll", response_model=VoiceEnrollResponse)
async def enroll_voice(payload: VoiceEnrollRequest, request: Request) -> VoiceEnrollResponse:
    """Enroll a voice profile by verifying the spoken challenge phrase."""
    try:
        return await _get_service(request).enroll(payload)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except RuntimeError as exc:
        code = status.HTTP_502_BAD_GATEWAY if "failed" in str(exc).lower() else status.HTTP_503_SERVICE_UNAVAILABLE
        raise HTTPException(status_code=code, detail=str(exc)) from exc


@router.post("/verify", response_model=VoiceVerifyResponse)
async def verify_voice(payload: VoiceVerifyRequest, request: Request) -> VoiceVerifyResponse:
    """Verify a spoken challenge phrase via Deepgram or ElevenLabs."""
    try:
        return await _get_service(request).verify(payload)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except RuntimeError as exc:
        code = status.HTTP_502_BAD_GATEWAY if "failed" in str(exc).lower() else status.HTTP_503_SERVICE_UNAVAILABLE
        raise HTTPException(status_code=code, detail=str(exc)) from exc
