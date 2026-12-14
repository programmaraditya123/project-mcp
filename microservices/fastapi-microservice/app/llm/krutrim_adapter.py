"""Krutrim Cloud OpenAI-compatible streaming & tool-calling LLM adapter."""
from __future__ import annotations

from collections.abc import AsyncIterator
from typing import Any
import httpx

from app.core.config import Settings
from app.llm.base import BaseLLMAdapter, NormalizedChunk
from app.llm.catalog import list_krutrim_models
from app.llm.normalizer import finalize_tool_calls, merge_tool_call_deltas, parse_sse_data_line
from app.schemas.chat import ModelDescriptorResponse


class KrutrimAdapter(BaseLLMAdapter):
    """Streaming adapter targeting Krutrim Cloud chat completions API."""

    provider_name = "krutrim"

    def __init__(self, client: httpx.AsyncClient, settings: Settings) -> None:
        self._client = client
        self._settings = settings

    def is_configured(self) -> bool:
        return bool(self._settings.krutrim_api_key.strip())

    def list_models(self) -> list[ModelDescriptorResponse]:
        return list_krutrim_models()

    async def stream_chat(
        self, *, model: str, messages: list[dict[str, Any]], tools: list[dict[str, Any]], max_tokens: int
    ) -> AsyncIterator[NormalizedChunk]:
        if not self.is_configured():
            yield NormalizedChunk(
                kind="error",
                error_code="MISSING_KRUTRIM_API_KEY",
                error_message="KRUTRIM_API_KEY is not configured on fastapi-microservice.",
            )
            return
        body: dict[str, Any] = {"model": model, "messages": messages, "stream": True, "temperature": 0.3, "max_tokens": max_tokens}
        if tools:
            body["tools"] = tools
            body["tool_choice"] = "auto"
        headers = {"Authorization": f"Bearer {self._settings.krutrim_api_key}", "Content-Type": "application/json"}
        endpoint = f"{self._settings.krutrim_base_url}/chat/completions"
        pending_tools: dict[int, dict[str, Any]] = {}
        finish_reason = "stop"
        try:
            async with self._client.stream("POST", endpoint, json=body, headers=headers, timeout=self._settings.request_timeout_s) as resp:
                if resp.status_code != 200:
                    err_text = (await resp.aread()).decode("utf-8", errors="ignore")[:240]
                    yield NormalizedChunk(kind="error", error_code="KRUTRIM_HTTP_ERROR", error_message=f"Krutrim HTTP {resp.status_code}: {err_text}")
                    return
                async for line in resp.aiter_lines():
                    parsed = parse_sse_data_line(line)
                    if parsed == "[DONE]" or parsed is None:
                        continue
                    choice = (parsed.get("choices") or [{}])[0]
                    delta = choice.get("delta") or {}
                    if delta.get("content"):
                        yield NormalizedChunk(kind="token", delta=str(delta["content"]))
                    if delta.get("tool_calls"):
                        merge_tool_call_deltas(pending_tools, delta["tool_calls"])
                    if choice.get("finish_reason"):
                        finish_reason = str(choice["finish_reason"])
            calls = finalize_tool_calls(pending_tools)
            if calls:
                yield NormalizedChunk(kind="tool_calls", tool_calls=calls, finish_reason="tool_calls")
                return
            yield NormalizedChunk(kind="done", finish_reason=finish_reason)
        except httpx.HTTPError as exc:
            yield NormalizedChunk(kind="error", error_code="KRUTRIM_NETWORK_ERROR", error_message=f"Krutrim request failed: {exc}")
