# TECH_STACK.md — `fastify-backend`

## Locked Stack
| Component | Choice | Notes |
|---|---|---|
| **Runtime & Language** | Node.js 22+ / Pure TypeScript | Migrate existing `.js` stubs in `modules/auth/` to `.ts` |
| **Web Framework** | Fastify (`fastify`, `@fastify/cors`, `@fastify/cookie`, `@fastify/rate-limit`) | Port `4000` locally; Zoho Catalyst AppSail in prod |
| **Primary Database** | Neon PostgreSQL via `@neondatabase/serverless` | Users, refresh tokens, conversations, MCP configs |
| **Redis / Bloom Filter** | `ioredis` + RedisBloom (`BF.RESERVE`, `BF.EXISTS`, `BF.ADD`) | Fast duplicate-username check (with graceful Redis `SET` fallback) |
| **Audit Logging** | Sync HTTP to `go-microservice` (`:8080`) → Apache Cassandra | Non-blocking timeout-guarded log emission via `modules/logs/` |
| **MCP Protocol** | `@modelcontextprotocol/sdk` | `stdio` and Streamable HTTP / SSE transports |
| **Auth & Validation** | `google-auth-library` (Google-only OAuth), `@fastify/jwt`, `zod` | Access Bearer JWT + HTTP-only refresh cookie |
| **Testing & Tooling** | `vitest`, `tsx`, `tsc` | Strictly **40–80 lines** per `.ts` file |
