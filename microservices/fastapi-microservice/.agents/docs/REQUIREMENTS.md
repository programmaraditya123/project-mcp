# Requirements — `fastapi-microservice`

## Functional Requirements
1. **Swappable LLM Provider Layer:**
   - Default provider is **Krutrim** (`KRUTRIM_API_KEY`, `KRUTRIM_BASE_URL`, `LLM_MODEL`).
   - Switching to another model/provider (e.g., OpenAI, Gemini, Anthropic, Ollama) requires only adding a new `BaseLLMAdapter` subclass and registering it in `app/llm/registry.py`.
2. **SSE Streaming Chat Endpoint:**
   - Accept `{ messages, tools, provider?, model?, temperature? }` from `fastify-backend` and stream normalized SSE events (`token`, `tool_call`, `done`, `error`).
3. **Model Discovery Endpoint:**
   - Expose configured providers and active default model to `fastify-backend`.

## Non-Functional Requirements
- Every `.py` file strictly **40–80 lines**.
- Stateless (no local session DB); safe for Zoho Catalyst horizontal scaling.
- Explicit timeouts (`connect`, `read`) on all `httpx` requests to LLM endpoints.
