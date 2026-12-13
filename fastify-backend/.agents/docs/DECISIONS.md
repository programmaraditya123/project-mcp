# Architectural Decisions — `fastify-backend`

- **FB-ADR-001 (Pure TypeScript):** Convert existing 0-byte `.js` files (`auth.controller.js`, `auth.routes.js`, `auth.schema.js`) to `.ts` and run strict TypeScript across `fastify-backend`.
- **FB-ADR-002 (`@neondatabase/serverless`):** Use Neon's official serverless driver directly with typed SQL repositories (`*.repository.ts`) rather than heavy ORMs, keeping files concise (40–80 lines).
- **FB-ADR-003 (RedisBloom via `ioredis`):** Use Redis Stack's `BF.EXISTS` / `BF.ADD` commands via `ioredis` for fast duplicate-username screening, seeded from Neon on boot and always verified against Neon on positive Bloom hits.
- **FB-ADR-004 (Sync Log Forwarding to Go):** `fastify-backend` formats and sends auth/MCP/error logs synchronously via `modules/logs/log.client.ts` to `go-microservice` (`:8080`), which writes to Apache Cassandra using `gocql`. `config/cassandra.ts` holds log-client configuration and fallback definitions.
- **FB-ADR-005 (Official `@modelcontextprotocol/sdk`):** All MCP server discovery and tool execution stays isolated in `modules/mcp/` inside `fastify-backend`.
- **FB-ADR-006 (Zoho Catalyst Deployment):** Package `fastify-backend` for Zoho Catalyst AppSail (Node 20+ runtime) with `PORT` and env secrets injected by Catalyst.
