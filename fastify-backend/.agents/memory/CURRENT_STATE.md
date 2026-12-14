# Current State — `fastify-backend`

**Last Updated:** 2026-12-14
**Phase:** Universal MCP Server Integration + Separate Cassandra Conversation History Gateway Routes.

## Implemented Files (all 40–80 lines, Pure TypeScript)
- `app.ts`, `server.ts`, `migrations/001_create_auth_tables.sql`, `migrations/002_create_mcp_tables.sql`
- `config/`: `env.ts`, `db.ts` (`withTransaction`), `redis.ts`, `cassandra.ts`, `storage.ts`, `schema.ts`, `mcpSchema.ts`
- `plugins/`: `database.plugin.ts`, `bloom.plugin.ts`, `auth.plugin.ts`
- `modules/logs/`: `log.types.ts` (API key/private key/token redaction), `log.client.ts`, `log.service.ts` (`emitAuthEvent`, `emitMcpEvent`)
- `modules/auth/`: `auth.types.ts`, `auth.schema.ts`, `auth.bloom.ts`, `auth.repository.ts`, `token.repository.ts`, `google.verifier.ts`, `token.service.ts`, `auth.service.ts`, `auth.controller.ts`, `auth.routes.ts`
- `modules/chat/`: `chat.types.ts`, `chat.schema.ts`, `chat.service.ts`, `chat.controller.ts`, `chat.routes.ts`, `conversation.schema.ts`, `conversation.service.ts`, `conversation.controller.ts`
- `modules/mcp/`: `mcp.types.ts`, `mcp.crypto.ts`, `mcp.ssrf.ts`, `mcp.schema.ts`, `mcp.repository.ts`, `mcp.credentials.repo.ts`, `mcp.oauth.repo.ts`, `mcp.tools.repo.ts`, `mcp.auth.types.ts`, `mcp.jwt.service.ts`, `mcp.auth.providers.ts`, `mcp.oauth.provider.ts`, `mcp.oauth.refresh.ts`, `mcp.oauth.service.ts`, `mcp.auth.discovery.ts`, `mcp.auth.service.ts`, `mcp.pool.ts`, `mcp.client.ts`, `mcp.discovery.ts`, `mcp.execution.ts`, `mcp.projector.ts`, `mcp.registry.ts`, `mcp.service.ts`, `mcp.controller.ts`, `mcp.auth.controller.ts`, `mcp.routes.ts`, `mcp.demo.ts`
- `tests/`: `auth/*`, `chat/{chat.routes.test,conversations.routes.test}.ts`, `mcp/{mockDb,mockMcpServer,testApp,mcp.routes.test,mcp.core.test,mcp.oauth.test,mcp.security.test}.ts`

## Catalyst AppSail (Development)
- Project: `project-mcp` (`81904000000114002`)
- Service: `project-mcp-fastify` (`81904000000119001`) -> `https://project-mcp-fastify-50048929163.development.catalystappsail.in`
