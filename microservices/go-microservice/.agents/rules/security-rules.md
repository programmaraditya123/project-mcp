# Security Rules — `go-microservice`

## Secrets & Credentials
- Load `CASSANDRA_HOSTS`, `CASSANDRA_KEYSPACE`, `CASSANDRA_USER`, `CASSANDRA_PASSWORD`, `REDIS_URL`, and `INTERNAL_SERVICE_SECRET` strictly from environment variables.
- Never commit `.env`; maintain `.env.example`.

## Endpoint & Log Hygiene
- Protect all `/internal/v1/*` routes with constant-time `subtle.ConstantTimeCompare` on `x-internal-secret` in `internal/middleware/`.
- Enforce strict JSON body size limits (`http.MaxBytesReader`) on `/internal/v1/logs` so oversized payloads cannot exhaust memory.
- Sanitize incoming log metadata in `log_service.go` — redact keys matching `password`, `token`, `secret`, `authorization`, or `cookie` before writing to Cassandra.
- Use parameterized CQL statements (`session.Query(...).WithContext(ctx)`) exclusively; never concatenate user input into CQL strings.
