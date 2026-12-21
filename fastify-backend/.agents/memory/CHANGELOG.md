# Changelog — `fastify-backend`

## [0.6.0] - 2026-12-21
### Removed
- Reverted external MCP server management implementation: deleted `modules/mcp/`, `tests/mcp/`, `config/mcpSchema.ts`, and `migrations/002_create_mcp_tables.sql`, uninstalled `@modelcontextprotocol/sdk`, and removed MCP env vars and route wiring from `app.ts`, `config/env.ts`, `config/schema.ts`, and `modules/chat/`. Existing Neon DB tables were left untouched.

## [0.5.1] - 2026-12-14
### Added
- Added authenticated conversation history proxy routes (`modules/chat/conversation.{schema,service,controller}.ts`, `chat.routes.ts`) for `GET /chat/conversations`, `GET /chat/conversations/:conversationId`, `PATCH /chat/conversations/:conversationId`, and `DELETE /chat/conversations/:conversationId` backed by separate Astra DB / Cassandra conversation storage on `fastapi-microservice`.
- Added `tests/chat/conversations.routes.test.ts` (17/17 `vitest` passing).

## [0.5.0] - 2026-12-14
### Added
- Built production Universal MCP Server Integration & Authentication System:
  - Normalized Neon schema (`migrations/002_create_mcp_tables.sql`, `config/mcpSchema.ts`): `mcp_servers`, `mcp_credentials`, `mcp_oauth_tokens`, `mcp_tools`, `mcp_oauth_sessions` with transactional updates (`db.withTransaction`).
  - Versioned AES-256-GCM credential keyring (`mcp.crypto.ts`) and SSRF/DNS-rebinding protection (`mcp.ssrf.ts`).
  - Pluggable authentication providers (`mcp.auth.providers.ts`, `mcp.jwt.service.ts`, `mcp.auth.discovery.ts`, `mcp.oauth.{provider,refresh,service}.ts`) supporting `none`, `oauth2_1` (PKCE S256, RFC 9728/8414, DCR, rotating refresh with single-flight lock), `api_key`, `jwt_bearer`, `jwt_sign` (`HS256`/`RS256`/`ES256`), `basic`, and `custom_headers`.
  - Bounded LRU/TTL session pool (`mcp.pool.ts`), paginated discovery (`mcp.discovery.ts`), Ajv schema validation (`mcp.execution.ts`), collision-safe LLM tool projection (`mcp.projector.ts`), REST routes mounted at `/api/mcp/*` and `/api/v1/mcp/*`, and `emitMcpEvent` audit logging.
  - Added 20-scenario Vitest suite (`tests/mcp/{mcp.routes,mcp.core,mcp.oauth,mcp.security}.test.ts`).

## [0.4.0] - 2026-12-14
### Added
- Implemented `modules/mcp/` with `@modelcontextprotocol/sdk` (`StreamableHTTPClientTransport` & `SSEClientTransport`), AES-256-GCM credential encryption (`mcp.crypto.ts`), Neon `mcp_servers` repository (`migrations/002_create_mcp_tables.sql`), tool schema validation, `/api/v1/mcp/internal/execute` callback for FastAPI, and built-in Video Sharing MCP server (`/api/v1/mcp/demo/video` exposing `find_your_videos`, `update_video_tags`, `update_video_description`).
- Wired user-enabled external MCP tools into `modules/chat/` (`chat.controller.ts`, `chat.service.ts`).
- Added `tests/mcp/mcp.routes.test.ts` (8/8 tests passing).

## [0.3.0] - 2026-12-14
### Added
- Added JWT-protected `modules/chat/` routes (`/api/v1/chat/{models,models/select,tools,stream,logs}`) proxying synchronously over HTTP/SSE to `fastapi-microservice` with `x-internal-secret` and `x-request-id`.
- Added `tests/chat/chat.routes.test.ts` verifying auth enforcement, SSE forwarding, and log retrieval.

## [0.2.2] - 2026-12-13
### Added
- Added root `GET /` live endpoint in `app.ts`, `X_ZOHO_CATALYST_LISTEN_PORT` precedence in `config/env.ts`, `app-config.json`, and `.catalystignore`.
- Deployed `project-mcp-fastify` to Zoho Catalyst AppSail Development (`https://project-mcp-fastify-50048929163.development.catalystappsail.in`) and synced runtime environment variables.

## [0.2.1] - 2026-12-13
### Fixed
- Bounded Redis connect/command timeouts and `pingRedis`/`closeRedis` status checks in `config/redis.ts`, added `connectionTimeoutMillis` in `config/db.ts`, and wrapped `bloomPlugin` startup warmup in a 4s timeout so unreachable Redis no longer triggers `AVV_ERR_PLUGIN_EXEC_TIMEOUT`.
- Added Vitest coverage in `tests/auth/auth.bloom.test.ts` verifying graceful `bloomPlugin` startup when Redis hangs.

## [0.2.0] - 2026-12-13
### Added
- Implemented Google-only OAuth (`google-auth-library`), JWT access + rotating HTTP-only refresh tokens, Neon PostgreSQL repositories (`@neondatabase/serverless`), RedisBloom duplicate-username check (`ioredis` with Redis `SET` fallback), and synchronous Cassandra log forwarding (`modules/logs/`).
- Added Vitest unit and `app.inject()` route tests (`tests/auth/`).

### Removed
- Removed empty legacy `.js` stubs in `modules/auth/` in favor of Pure TypeScript.

## [0.1.0] - 2026-12-13
### Added
- Completed `AGENTS.md` and `.agents/` docs, rules, skills, memory, and session workflow.
