---
name: feature-development
description: >-
  Use this skill when adding LLM adapters, MCP tools, or endpoints inside
  fastapi-microservice.
---

# Feature Development — `fastapi-microservice`

1. **Adding/Swapping an LLM Provider:**
   - Implement `BaseLLMAdapter` (`app/llm/base.py`) in `app/llm/<provider>_adapter.py` (40–80 lines).
   - Map provider chunks to `NormalizedStreamChunk` in `app/llm/normalizer.py`.
   - Register the adapter in `app/llm/registry.py`.
2. **Adding an Endpoint:**
   - Define Pydantic v2 schemas in `app/schemas/`, logic in `app/services/`, and thin FastAPI routes in `app/api/` protected by `x-internal-secret`.
3. **Verify:**
   - Keep every `.py` file **40–80 lines**.
   - Add `pytest` tests mocking outbound `httpx` calls, run `pytest`, and update `.agents/memory/`.
