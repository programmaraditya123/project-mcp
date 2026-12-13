---
name: deployment
description: >-
  Use this skill when building, configuring, or deploying go-microservice to
  Zoho Catalyst.
---

# Deploy `go-microservice` to Zoho Catalyst

1. **Build & Verify:**
   - Run `go vet ./...` and `go test ./...`.
   - Confirm every `.go` file is **40–80 lines**.
   - Build binary (`CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o bin/server main.go`) or configure Catalyst Go AppSail buildpack.
2. **Catalyst AppSail Config:**
   - Bind HTTP server to `0.0.0.0` using `X_ZOHO_CATALYST_LISTEN_PORT` (fallback `PORT`, then `8080`).
   - Set health check endpoint `/health`.
3. **Environment Variables:**
   - Configure `CASSANDRA_HOSTS`, `CASSANDRA_KEYSPACE`, `CASSANDRA_USER`, `CASSANDRA_PASSWORD`, `REDIS_URL`, and `INTERNAL_SERVICE_SECRET`.
4. **Post-Deploy Check:**
   - Confirm `/health` reports `"cassandra": "ok"` and `/internal/v1/logs` accepts authenticated test events.
