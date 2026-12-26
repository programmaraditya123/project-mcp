"""Pluggable LLM adapter interface with Krutrim OpenAI-compatible provider."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol
import httpx

from app.core.config import Settings

SYSTEM_PROMPT = (
    "You are TokenlessAI, a concise, accurate assistant for Model Context Protocol "
    "workflows. Answer directly to minimize token usage."
)


@dataclass(frozen=True)
class LLMResult:
    """Normalized reply and token accounting returned by any LLM adapter."""

    content: str
    tokens_used: int
    provider: str


class BaseLLMAdapter(Protocol):
    """Abstract adapter so LLM providers can be swapped via configuration."""

    async def generate(self, messages: list[dict[str, str]]) -> LLMResult: ...


class KrutrimLLMAdapter:
    """Calls Krutrim's OpenAI-compatible chat completions endpoint via httpx."""

    def __init__(self, settings: Settings) -> None:
        self._api_key = settings.krutrim_api_key
        self._model = settings.llm_model
        self._base_url = settings.krutrim_base_url
        self._timeout = settings.http_timeout_seconds

    async def generate(self, messages: list[dict[str, str]]) -> LLMResult:
        if not self._api_key:
            last_prompt = messages[-1]["content"] if messages else ""
            return LLMResult(
                content=(
                    f"Message saved for your conversation. Configure KRUTRIM_API_KEY "
                    f"to stream live model answers for: \"{last_prompt[:120]}\"."
                ),
                tokens_used=0,
                provider="preview",
            )

        payload = {
            "model": self._model,
            "messages": [{"role": "system", "content": SYSTEM_PROMPT}, *messages],
            "temperature": 0.4,
            "max_tokens": 512,
        }
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            response = await client.post(
                f"{self._base_url}/chat/completions",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()

        content = str(data["choices"][0]["message"]["content"]).strip()
        usage = data.get("usage", {})
        tokens = int(usage.get("total_tokens", 0))
        return LLMResult(content=content, tokens_used=tokens, provider=f"krutrim:{self._model}")


def create_llm_adapter(settings: Settings) -> BaseLLMAdapter:
    """Factory returning the configured LLM adapter."""
    return KrutrimLLMAdapter(settings)
