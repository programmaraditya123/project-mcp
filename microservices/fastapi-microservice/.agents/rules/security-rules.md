# Security Rules — `fastapi-microservice`

## API Keys & Secrets
- Store `KRUTRIM_API_KEY`, `LLM_PROVIDER`, `LLM_MODEL`, and `INTERNAL_SERVICE_SECRET` in `.env` (gitignored) and Zoho Catalyst environment config; maintain `.env.example`.
- Never log `KRUTRIM_API_KEY`, bearer tokens, or raw user secrets.

## Internal Endpoint Protection
- Verify `x-internal-secret` (or internal service token) on `/internal/v1/*` endpoints so only `fastify-backend` can invoke LLM inference.
- Validate all incoming messages, model overrides, and tool schemas with Pydantic v2 before sending to Krutrim or any swapped LLM provider.
- Enforce strict request timeouts and max-token / payload-size limits to prevent runaway LLM costs or hung streams.
