# System Architecture — `fastapi-microservice`

`fastapi-microservice` is an internal stateless compute service called synchronously by `fastify-backend` (`:4000`).

```mermaid
flowchart LR
  FB["fastify-backend (:4000)"] -->|"Sync HTTP + SSE"| FA["fastapi-microservice (:8000)"]
  FA --> REG["app/llm/registry.py"]
  REG --> KR["KrutrimAdapter (default)"]
  REG --> ALT["Future / Swapped Providers"]
  FA --> MCP["app/mcp/ (Python MCP SDK)"]
```

## File Layout
- `main.py` — Entrypoint & lifespan (`httpx.AsyncClient`, adapter registry init).
- `app/api/` — `health.py`, `chat.py`, `models.py`.
- `app/core/` — `config.py`, `security.py`, `exceptions.py`.
- `app/llm/` — `base.py`, `krutrim_adapter.py`, `registry.py`, `normalizer.py`.
- `app/mcp/` — Internal Python MCP tool definitions.
- `app/services/` — `chat_service.py`.
- `app/schemas/` — `chat.py`, `llm.py`.
