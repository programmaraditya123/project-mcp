# Current State — `fastify-backend`

**Last Updated:** 2026-12-14
**Phase:** Production Universal MCP Server Integration & Authentication System implemented across `fastify-backend`.

## Implemented Files (all 40–80 lines, Pure TypeScript)
- `app.ts`, `server.ts`, `migrations/001_create_auth_tables.sql`, `migrations/002_create_mcp_tables.sql`
- `config/`: `env.ts`, `db.ts` (`withTransaction`), `redis.ts`, `cassandra.ts`, `storage.ts`, `schema.ts`, `mcpSchema.ts`
- `plugins/`: `database.plugin.ts`, `bloom.plugin.ts`, `auth.plugin.ts`
- `modules/logs/`: `log.types.ts` (API key/private key/token redaction), `log.client.ts`, `log.service.ts` (`emitAuthEvent`, `emitMcpEvent`)
- `modules/auth/`: `auth.types.ts`, `auth.schema.ts`, `auth.bloom.ts`, `auth.repository.ts`, `token.repository.ts`, `google.verifier.ts`, `token.service.ts`, `auth.service.ts`, `auth.controller.ts`, `auth.routes.ts`
- `modules/chat/`: `chat.types.ts`, `chat.schema.ts`, `chat.service.ts`, `chat.controller.ts`, `chat.routes.ts`
- `modules/mcp/`: `mcp.types.ts`, `mcp.crypto.ts` (versioned AES-256-GCM keyring), `mcp.ssrf.ts` (SSRF + DNS rebinding guard), `mcp.schema.ts` (Zod + Ajv), `mcp.repository.ts`, `mcp.credentials.repo.ts`, `mcp.oauth.repo.ts`, `mcp.tools.repo.ts`, `mcp.auth.types.ts`, `mcp.jwt.service.ts` (`HS256`/`RS256`/`ES256`), `mcp.auth.providers.ts` (pluggable providers), `mcp.oauth.provider.ts`, `mcp.oauth.refresh.ts` (single-flight refresh lock), `mcp.oauth.service.ts`, `mcp.auth.discovery.ts`, `mcp.auth.service.ts`, `mcp.pool.ts` (bounded LRU/TTL pool), `mcp.client.ts`, `mcp.discovery.ts` (paginated `tools/list`), `mcp.execution.ts`, `mcp.projector.ts` (`<slug>_<id4>__<tool>`), `mcp.registry.ts`, `mcp.service.ts`, `mcp.controller.ts`, `mcp.auth.controller.ts`, `mcp.routes.ts` (`/api/mcp/*` & `/api/v1/mcp/*`), `mcp.demo.ts`
- `tests/`: `auth/*`, `chat/*`, `mcp/{mockDb,mockMcpServer,testApp,mcp.routes.test,mcp.core.test,mcp.oauth.test,mcp.security.test}.ts`

## Catalyst AppSail (Development)
- Project: `project-mcp` (`81904000000114002`)
- Service: `project-mcp-fastify` (`81904000000119001`) -> `https://project-mcp-fastify-50048929163.development.catalystappsail.in`
