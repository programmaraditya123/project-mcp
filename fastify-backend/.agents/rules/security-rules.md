# Security Rules — `fastify-backend`

## Credentials & Secrets
- Load all secrets via `config/env.ts` validated with Zod at startup (`DATABASE_URL`, `REDIS_URL`, `GOOGLE_CLIENT_ID`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `FASTAPI_URL`, `GO_LOG_URL`, `INTERNAL_SERVICE_SECRET`).
- Never commit `.env`; keep `.env.example` updated.

## Google-Only Auth & Bloom Filter Safety
- Authenticate users **exclusively** via Google ID Token verification (`google-auth-library` `verifyIdToken` checking `audience: GOOGLE_CLIENT_ID` and `email_verified === true`).
- Access tokens: short-lived JWT (`Authorization: Bearer`); Refresh tokens: HTTP-only, `Secure` (in prod), `SameSite=Lax` cookie + SHA-256 hash stored in Neon.
- **Bloom Filter invariant:** A `BF.EXISTS` return of `0` guarantees the username does not exist; a return of `1` may be a false positive and **must** be verified via `SELECT` on Neon PostgreSQL. Enforce `UNIQUE (username)` in Neon.
- Apply `@fastify/rate-limit` backed by `ioredis` on `/auth/google` and `/auth/check-username`.

## MCP & Audit Log Hygiene
- Never expose MCP server env vars/secrets to `frontend`.
- Strip JWTs, cookies, Google ID tokens, and secret MCP headers before sending audit logs to `go-microservice` (Cassandra).
