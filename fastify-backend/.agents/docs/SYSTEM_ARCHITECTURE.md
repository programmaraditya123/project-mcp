# System Architecture — `fastify-backend`

`fastify-backend` sits at the center of Project-MCP (port `4000`, deployed on Zoho Catalyst).

```mermaid
flowchart LR
  FE["frontend (:3000)"] -->|"REST + SSE"| FB["fastify-backend (:4000)"]
  FB -->|"BF.EXISTS / BF.ADD"| RD["RedisBloom (ioredis)"]
  FB -->|"SQL"| PG["Neon PostgreSQL (@neondatabase/serverless)"]
  FB -->|"MCP SDK"| MCP["MCP Servers"]
  FB -->|"Sync HTTP / SSE"| FA["fastapi-microservice (:8000)"]
  FB -->|"Sync HTTP /logs"| GO["go-microservice (:8080)"]
```

## Existing & Target File Map
- `server.ts` / `app.ts` — Bootstraps Fastify, plugins, error handler, and route modules.
- `config/` — `env.ts`, `db.ts` (Neon pool/client), `redis.ts` (`ioredis`), `cassandra.ts` (log forwarding endpoint/settings), `storage.ts`.
- `plugins/` — `database.plugin.ts`, `auth.plugin.ts` (JWT verify hook), `bloom.plugin.ts` (RedisBloom reserve + warmup).
- `modules/auth/` — `auth.routes.ts`, `auth.controller.ts`, `auth.service.ts`, `auth.repository.ts`, `auth.bloom.ts`, `auth.schema.ts`, `auth.types.ts`.
- `modules/logs/` — `log.client.ts` (HTTP client to `:8080`), `log.service.ts`, `log.types.ts`.
- `modules/chat/` & `modules/mcp/` — Chat/SSE orchestration and `@modelcontextprotocol/sdk` client manager.
