# Changelog — `fastify-backend`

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
