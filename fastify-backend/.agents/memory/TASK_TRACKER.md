# Task Tracker — `fastify-backend`

## Completed
- [x] Finalized `fastify-backend` tech stack and `.agents/` specs
- [x] Configured `package.json`, `tsconfig.json`, `.env.example`, and SQL migrations (`001`, `002`)
- [x] Implemented Pure TypeScript Google-only Auth + RedisBloom + Neon PostgreSQL
- [x] Implemented `modules/logs/` synchronous HTTP log client (`emitAuthEvent` + `emitMcpEvent`) to `go-microservice` (`:8080`)
- [x] Implemented `modules/chat/` (`chat.types.ts`, `chat.schema.ts`, `chat.service.ts`, `chat.controller.ts`, `chat.routes.ts`)
- [x] Implemented Universal MCP Server Integration & Authentication System (`modules/mcp/`):
  - Pluggable `McpAuthProvider` architecture (`none`, `oauth2_1`, `api_key`, `jwt_bearer`, `jwt_sign`, `basic`, `custom_headers`)
  - OAuth 2.1 + PKCE S256 + RFC 9728/8414 discovery + DCR + single-flight refresh rotation & revocation handling
  - Versioned AES-256-GCM keyring (`MCP_ENCRYPTION_KEYS_JSON`), SSRF + DNS rebinding guard, Ajv input schema validation, bounded LRU/TTL client pool, paginated `tools/list`, transactional DB sync preserving tool toggles
  - Mounted routes at both `/api/mcp/*` and `/api/v1/mcp/*` with rate limiting and body caps
- [x] Verified all 20 scenarios via `tests/mcp/{mcp.routes,mcp.core,mcp.oauth,mcp.security}.test.ts` + 40–80 line audit

## Pending
- [ ] Add Neon PostgreSQL conversation & message history persistence (`conversations`, `messages`)
