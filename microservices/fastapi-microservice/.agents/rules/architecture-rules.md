# Architecture Rules — `fastapi-microservice`

## Core Responsibilities
- Execute AI chat completions and tool-calling decisions for `fastify-backend` over synchronous HTTP/SSE (port `8000`).
- Maintain a **provider-agnostic LLM adapter layer** (`app/llm/`) with **Krutrim** as default and runtime/config model switching.
- Host Python-based internal MCP tools/utilities (`app/mcp/`) using the official Python `mcp` SDK.

## Directory Layout
- `main.py` — FastAPI app factory, lifespan, router mounting, Uvicorn entrypoint.
- `app/core/` — `config.py` (Pydantic Settings), `exceptions.py`, `security.py` (internal service header/token check).
- `app/api/` — `health.py`, `chat.py` (SSE streaming endpoint), `models.py` (available models/provider switch).
- `app/llm/` — `base.py` (abstract adapter), `krutrim_adapter.py`, `registry.py` (factory/swappable providers), `normalizer.py`.
- `app/mcp/` — Python MCP tool registry/clients (`mcp` SDK).
- `app/services/` — `chat_service.py` (prompt assembly, tool-call turn loop).
- `app/schemas/` — Pydantic v2 request/response/stream event models.

## Boundary Rules
- Never connect directly to Neon PostgreSQL, RedisBloom, or Apache Cassandra; `fastify-backend` sends context and receives streamed events.
- Routes in `app/api/` never call Krutrim HTTP endpoints directly; always go through `chat_service.py` → `app/llm/registry.py`.
