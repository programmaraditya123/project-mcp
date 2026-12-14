# Database Schema — `fastify-backend`

## Neon PostgreSQL (`@neondatabase/serverless`)
Managed via SQL migrations in `migrations/` (`001_create_auth_tables.sql`, `002_create_mcp_tables.sql`, also idempotently initialized at boot in `config/db.ts`).

### `users`
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `google_sub` `TEXT UNIQUE NOT NULL`
- `email` `VARCHAR(255) UNIQUE NOT NULL`
- `username` `VARCHAR(32) UNIQUE`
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

### `mcp_servers`
- `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `user_id` `UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE`
- `name` `VARCHAR(100) NOT NULL`
- `server_url` `TEXT NOT NULL`
- `transport` `VARCHAR(24) NOT NULL DEFAULT 'streamable_http'` (`streamable_http` | `sse`)
- `auth_type` `VARCHAR(24) NOT NULL DEFAULT 'none'` (`none` | `bearer` | `api_key` | `custom_headers`)
- `encrypted_auth` `TEXT` (AES-256-GCM encrypted credentials; never exposed to `frontend`)
- `enabled` `BOOLEAN NOT NULL DEFAULT true`
- `discovered_tools` `JSONB NOT NULL DEFAULT '[]'::jsonb`
- `last_tested_at` `TIMESTAMPTZ`
- `last_error` `TEXT`
- `created_at` `TIMESTAMPTZ DEFAULT now()`
- `updated_at` `TIMESTAMPTZ DEFAULT now()`

## RedisBloom & Cassandra Ownership
- **RedisBloom (`ioredis`)**: Key `usernames:bloom` (error rate `0.001`, capacity `1,000,000`), fallback `usernames:set`.
- **Apache Cassandra / Astra DB**: Stores `user_chat_logs` (written by `fastapi-microservice` with Astra Data API / CQL fallback) and `auth_logs` / `mcp_tool_logs`.
