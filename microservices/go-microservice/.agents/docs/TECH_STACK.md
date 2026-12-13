# TECH_STACK.md — `go-microservice`

## Locked Stack
| Component | Choice | Notes |
|---|---|---|
| **Language & Runtime** | Go 1.23+ | Strictly **40–80 lines** per `.go` file |
| **HTTP Router** | `github.com/go-chi/chi/v5` | Lightweight, stdlib `net/http` compatible, port `8080` |
| **Cassandra Driver** | `github.com/gocql/gocql` | Time-series auth, MCP, and API log tables |
| **Redis Client** | `github.com/redis/go-redis/v9` | Optional telemetry/rate-limit counters |
| **Logging** | Stdlib `log/slog` | Structured JSON stdout logs with `request_id` |
| **Testing** | Stdlib `testing` + `net/http/httptest` | `go test ./...`, `go vet ./...` |
| **Deployment** | Zoho Catalyst AppSail (Go binary) | Single compiled static binary |
