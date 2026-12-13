# Current State — `fastify-backend`

**Last Updated:** 2026-12-13
**Phase:** Google-only Auth + RedisBloom + Neon PostgreSQL + Cassandra log client implemented and tested.

## Implemented Files (all 40–80 lines, Pure TypeScript)
- `app.ts`, `server.ts`, `migrations/001_create_auth_tables.sql`, `.env.example`
- `config/`: `env.ts`, `db.ts`, `redis.ts`, `cassandra.ts`, `storage.ts`
- `plugins/`: `database.plugin.ts`, `bloom.plugin.ts`, `auth.plugin.ts`
- `modules/logs/`: `log.types.ts`, `log.client.ts`, `log.service.ts`
- `modules/auth/`: `auth.types.ts`, `auth.schema.ts`, `auth.bloom.ts`, `auth.repository.ts`, `token.repository.ts`, `google.verifier.ts`, `token.service.ts`, `auth.service.ts`, `auth.controller.ts`, `auth.routes.ts`
- `tests/auth/`: `auth.bloom.test.ts`, `auth.routes.test.ts` (6/6 passing)

## Pending
- Restore Redis Cloud `REDIS_URL` in `.env` with port `:16843` (was truncated to `:168` and temporarily set to `redis://localhost:6379`)
- Implement `modules/mcp/` and `modules/chat/`
