# Authentication & Service Trust — `fastapi-microservice`

`fastapi-microservice` does **not** manage end-user registration, passwords, Bloom filters, or JWT issuance (those belong exclusively to `fastify-backend`).

## Service-to-Service Auth
- All `/internal/v1/*` routes validate `x-internal-secret` using constant-time comparison (`hmac.compare_digest`) in `app/core/security.py`.
- Public exposure should be restricted in Zoho Catalyst / CORS so only `fastify-backend` calls `/internal/v1/*`.
- End-user context (e.g., `user_id` or `x-request-id` for tracing) is passed explicitly in internal headers/payloads when needed, never raw user JWTs or passwords.
