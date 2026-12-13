# Authentication & Bloom Filter Design — `fastify-backend`

## Google-Only Auth + Username Onboarding
Authentication is **exclusively Google OAuth (Google Identity Services ID Token)** — there are no passwords or email/password signup endpoints.

## Module Locations
- `plugins/auth.plugin.ts` — JWT verification (`@fastify/jwt`) & `request.user` decorator.
- `plugins/bloom.plugin.ts` — Reserves RedisBloom filter (`BF.RESERVE usernames:bloom 0.001 1000000`, with graceful Redis `SET` fallback if RedisBloom module is absent) and warms up existing usernames from Neon on startup.
- `modules/auth/auth.bloom.ts` — `mightExistUsername(username)` and `addUsernameToBloom(username)`.
- `modules/auth/auth.service.ts`, `auth.repository.ts`, `auth.controller.ts`, `auth.routes.ts`, `auth.schema.ts`, `auth.types.ts`.

## Auth & Duplicate Username Check Flow
1. Frontend renders Google Sign-In (`GOOGLE_CLIENT_ID`) and posts `{ credential }` (Google ID Token) to `POST /api/v1/auth/google`.
2. `auth.service.ts` verifies the Google ID Token via `google-auth-library` (`audience: GOOGLE_CLIENT_ID`).
3. Upserts user in Neon PostgreSQL (`google_sub`, `email`, `display_name`, `avatar_url`). New users get `needsUsername: true` until they pick a `@username`.
4. Live username check (`GET /api/v1/auth/check-username?username=...`) queries RedisBloom `BF.EXISTS`:
   - `0` → definitely available (skips Neon).
   - `1` → possible false positive → confirmed against Neon `SELECT 1 FROM users WHERE username = $1`.
5. `POST /api/v1/auth/username` atomically sets `username` in Neon (`UNIQUE`), calls `BF.ADD`, and logs `AUTH_USERNAME_SET` to Cassandra via `go-microservice`.
6. Issues short-lived JWT access token (`15m`, Bearer) + rotating HTTP-only refresh cookie (`7d`).
