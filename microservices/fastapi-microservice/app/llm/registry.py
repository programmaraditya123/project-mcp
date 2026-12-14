"""Pluggable LLM provider & runtime model switcher registry."""
from __future__ import annotations

from app.core.config import Settings
from app.llm.base import BaseLLMAdapter
from app.schemas.chat import ModelCatalogResponse, ModelDescriptorResponse


class ModelRegistry:
    """Manages registered LLM adapters and mutable runtime model selection."""

    def __init__(self, settings: Settings) -> None:
        self._adapters: dict[str, BaseLLMAdapter] = {}
        self._active_provider = settings.llm_provider
        self._active_model = settings.llm_model

    def register_adapter(self, adapter: BaseLLMAdapter) -> None:
        """Register an LLM provider adapter by its provider_name."""
        self._adapters[adapter.provider_name] = adapter

    def get_adapter(self, provider: str | None = None) -> BaseLLMAdapter:
        """Resolve an adapter for the requested or active provider."""
        target = (provider or self._active_provider).strip().lower()
        adapter = self._adapters.get(target)
        if not adapter:
            raise ValueError(f"Unsupported LLM provider: {target}")
        return adapter

    def get_selection(self, provider: str | None = None, model: str | None = None) -> tuple[str, str]:
        """Return effective (provider, model) pair honoring per-request overrides."""
        eff_provider = (provider or self._active_provider).strip().lower()
        eff_model = (model or self._active_model).strip()
        if eff_provider not in self._adapters:
            raise ValueError(f"Unsupported LLM provider: {eff_provider}")
        if not eff_model:
            raise ValueError("Model identifier must not be empty")
        return eff_provider, eff_model

    def select_model(self, provider: str, model: str) -> ModelCatalogResponse:
        """Switch the active default provider and model at runtime."""
        eff_provider, eff_model = self.get_selection(provider, model)
        self._active_provider = eff_provider
        self._active_model = eff_model
        return self.get_catalog()

    def get_catalog(self) -> ModelCatalogResponse:
        """Return active selection, configuration readiness, and all known models."""
        models: list[ModelDescriptorResponse] = []
        for adapter in self._adapters.values():
            models.extend(adapter.list_models())
        if not any(m.id == self._active_model and m.provider == self._active_provider for m in models):
            models.insert(
                0,
                ModelDescriptorResponse(
                    id=self._active_model,
                    label=f"Custom ({self._active_model})",
                    provider=self._active_provider,
                    description="User-selected custom model identifier.",
                ),
            )
        active_adapter = self._adapters.get(self._active_provider)
        return ModelCatalogResponse(
            default_provider=self._active_provider,
            default_model=self._active_model,
            configured=bool(active_adapter and active_adapter.is_configured()),
            models=models,
        )
