"""Abstract base contract for pluggable LLM providers in fastapi-microservice."""
from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import AsyncIterator
from dataclasses import dataclass, field
from typing import Any

from app.schemas.chat import ModelDescriptorResponse


@dataclass(slots=True)
class NormalizedChunk:
    """Unified streaming event emitted by every LLM provider adapter."""

    kind: str  # "token" | "tool_calls" | "done" | "error"
    delta: str = ""
    tool_calls: list[dict[str, Any]] = field(default_factory=list)
    finish_reason: str = "stop"
    usage: dict[str, Any] = field(default_factory=dict)
    error_code: str = ""
    error_message: str = ""


class BaseLLMAdapter(ABC):
    """Provider-agnostic interface so models/providers can swap without caller changes."""

    provider_name: str

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True when required provider credentials are present."""

    @abstractmethod
    def list_models(self) -> list[ModelDescriptorResponse]:
        """Return curated models supported by this provider."""

    @abstractmethod
    def stream_chat(
        self,
        *,
        model: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
        max_tokens: int,
    ) -> AsyncIterator[NormalizedChunk]:
        """Yield normalized token, tool_calls, done, or error chunks."""
