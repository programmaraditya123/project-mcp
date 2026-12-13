# Architecture Rules — `fastify-backend`

## Core Responsibilities
- Public REST/SSE gateway on port `4000` (sole backend reachable by `frontend`).
- Authentication & session lifecycle (`modules/auth/`): Argon2 + JWT + HTTP-only refresh cookie + RedisBloom duplicate-username pre-check + Neon PostgreSQL persistence.
- MCP host & execution gate (`modules/mcp/`): Manage `@modelcontextprotocol/sdk` client connections, tool discovery, argument validation, permission checks, and execution timeouts.
- Chat & conversation orchestration (`modules/chat/`): Persist conversations/messages in Neon; proxy LLM turns synchronously via HTTP/SSE to `fastapi-microservice` (`:8000`).
- Audit log emission (`modules/logs/`): Forward structured auth, MCP, and API events synchronously to `go-microservice` (`:8080`) for Apache Cassandra storage.

## Module & Directory Structure
- `app.ts` / `server.ts` — Fastify factory, plugin/module registration, server bootstrap.
- `config/` — `env.ts`, `db.ts` (Neon), `redis.ts` (`ioredis`), `cassandra.ts` (log client config), `storage.ts`.
- `plugins/` — `auth.plugin.ts`, `database.plugin.ts`, `bloom.plugin.ts`.
- `modules/<feature>/` — `<f>.routes.ts`, `<f>.controller.ts`, `<f>.service.ts`, `<f>.repository.ts`, `<f>.schema.ts`, `<f>.types.ts` (plus `auth.bloom.ts` in `modules/auth/`).

## Boundary Rules
- Routes never query Neon or Redis directly; call controllers → services → repositories/clients.
- Never run LLM inference inside Fastify; delegate to `fastapi-microservice`.
- Never write directly to Cassandra in request hot paths unless `go-microservice` is explicitly bypassed via documented fallback.
