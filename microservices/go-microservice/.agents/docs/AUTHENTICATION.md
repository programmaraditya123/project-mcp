# Authentication & Service Trust — `go-microservice`

`go-microservice` does **not** issue user JWTs or verify user passwords (handled by `fastify-backend`), though it logs auth outcomes (`REGISTER`, `LOGIN_SUCCESS`, `LOGIN_FAILED`, `BLOOM_CHECK`) to Cassandra.

## Internal Service Security
- Every `/internal/v1/*` route runs `internal_auth.go` middleware verifying `x-internal-secret` via `subtle.ConstantTimeCompare`.
- `fastify-backend` never forwards raw passwords, JWTs, or refresh tokens in log payloads; `sanitizer.go` also strips sensitive keys defensively before Cassandra insert.
