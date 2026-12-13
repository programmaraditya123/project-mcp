# Database Schema — `fastify-backend`

## Neon PostgreSQL (`@neondatabase/serverless`)
Managed via SQL migrations in `migrations/` (also idempotently initialized via `migrations/001_create_auth_tables.sql`).

### `users`
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `google_sub` `TEXT UNIQUE NOT NULL`
- `email` `VARCHAR(255) UNIQUE NOT NULL`
- `username` `VARCHAR(32) UNIQUE` (lowercase normalized; `NULL` until Google user completes username step)
- `display_name` `VARCHAR(120) NOT NULL`
- `avatar_url` `TEXT`
- `created_at` `TIMESTAMPTZ DEFAULT now()`
- `updated_at` `TIMESTAMPTZ DEFAULT now()`

### `refresh_tokens`
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `user_id` `UUID REFERENCES users(id) ON DELETE CASCADE`
- `token_hash` `TEXT UNIQUE NOT NULL`
- `expires_at` `TIMESTAMPTZ NOT NULL`
- `revoked_at` `TIMESTAMPTZ`

### `conversations` & `messages` & `mcp_servers`
- Planned in subsequent milestones (`modules/chat/`, `modules/mcp/`).

## RedisBloom & Cassandra Ownership
- **RedisBloom (`ioredis`)**: Key `usernames:bloom` (error rate `0.001`, capacity `1,000,000`), fallback `usernames:set` if Redis instance lacks RedisBloom module.
- **Apache Cassandra**: Owned by `go-microservice` (`:8080`); stores `auth_logs` and `mcp_tool_logs`.
