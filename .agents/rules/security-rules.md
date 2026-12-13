# Monorepo Security Rules

## Secrets & Environment Variables
- Never hardcode API keys (Krutrim, Neon, JWT secrets, Cassandra credentials, Redis passwords, MCP tokens).
- Keep real secrets only in local `.env` (gitignored) or platform secrets (Vercel / Zoho Catalyst); maintain `.env.example` in every service.
- Never expose MCP server credentials, DB URLs, or internal microservice URLs to `frontend`.

## Auth & Data Protection
- Hash passwords with **Argon2** (`argon2`) in `fastify-backend`.
- Issue short-lived **JWT access tokens** and **HTTP-only `SameSite` refresh cookies**.
- Validate every protected endpoint via `auth.plugin.ts` before routing to chat, MCP, or microservice calls.
- Bloom filter (`BF.EXISTS`) is an optimization; **always** verify positive hits against Neon PostgreSQL and enforce `UNIQUE` DB constraints.

## Logging & MCP Safety
- Never log passwords, JWTs, refresh tokens, API keys, or sensitive MCP tool arguments to Cassandra or stdout.
- Authorize user ownership of MCP server configs and conversations before every MCP tool invocation.
- Validate MCP tool arguments against the tool's JSON Schema and enforce execution timeouts.
