"""Curated model descriptors for Krutrim Cloud and future pluggable providers."""
from __future__ import annotations

from app.schemas.chat import ModelDescriptorResponse

KRUTRIM_MODELS: tuple[ModelDescriptorResponse, ...] = (
    ModelDescriptorResponse(
        id="gpt-oss-120b",
        label="Krutrim ChatGPT (gpt-oss-120b)",
        provider="krutrim",
        description="Default OpenAI open-weights 120B model on Krutrim Cloud with tool calling.",
    ),
    ModelDescriptorResponse(
        id="gpt-oss-20b",
        label="Krutrim ChatGPT Mini (gpt-oss-20b)",
        provider="krutrim",
        description="Faster lightweight 20B ChatGPT-class model on Krutrim Cloud.",
    ),
    ModelDescriptorResponse(
        id="gemma-4-31b-it",
        label="Gemma 4 31B Instruct",
        provider="krutrim",
        description="Google Gemma 31B instruction-tuned model hosted on Krutrim.",
    ),
    ModelDescriptorResponse(
        id="Qwen3.5-9B",
        label="Qwen 3.5 9B",
        provider="krutrim",
        description="Compact low-latency Qwen model on Krutrim Cloud.",
    ),
)


def list_krutrim_models() -> list[ModelDescriptorResponse]:
    """Return selectable Krutrim Cloud models in display order."""
    return list(KRUTRIM_MODELS)


def is_known_krutrim_model(model_id: str) -> bool:
    """Return True if model_id matches a curated Krutrim descriptor."""
    return any(item.id == model_id for item in KRUTRIM_MODELS)
