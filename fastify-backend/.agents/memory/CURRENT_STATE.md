# Current State — `fastify-backend`

**Last Updated:** 2026-12-21
**Phase:** Pure TypeScript Fastify Gateway (Google Auth + RedisBloom + Neon PostgreSQL + Krutrim Chat Proxy + Separate Cassandra Conversation History). External MCP server management reverted/removed.

## Implemented Files (all 40–80 lines, Pure TypeScript)
- `app.ts`, `server.ts`, `migrations/001_create_auth_tables.sql`
- `config/`: `env.ts`, `db.ts` (`withTransaction`), `redis.ts`, `cassandra.ts`, `storage.ts`, `schema.ts`
- `plugins/`: `database.plugin.ts`, `bloom.plugin.ts`, `auth.plugin.ts`
- `modules/logs/`: `log.types.ts` (API key/private key/token redaction), `log.client.ts`, `log.service.ts` (`emitAuthEvent`, `emitMcpEvent`)
- `modules/auth/`: `auth.types.ts`, `auth.schema.ts`, `auth.bloom.ts`, `auth.repository.ts`, `token.repository.ts`, `google.verifier.ts`, `token.service.ts`, `auth.service.ts`, `auth.controller.ts`, `auth.routes.ts`
- `modules/chat/`: `chat.types.ts`, `chat.schema.ts`, `chat.service.ts`, `chat.controller.ts`, `chat.routes.ts`, `conversation.schema.ts`, `conversation.service.ts`, `conversation.controller.ts`
- `tests/`: `auth/*`, `chat/{chat.routes.test,conversations.routes.test}.ts`

## Catalyst AppSail (Development)
- Project: `project-mcp` (`81904000000114002`)
- Service: `project-mcp-fastify` (`81904000000119001`) -> `https://project-mcp-fastify-50048929163.development.catalystappsail.in`
