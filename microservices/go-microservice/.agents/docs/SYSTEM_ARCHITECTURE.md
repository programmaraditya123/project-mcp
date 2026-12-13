# System Architecture — `go-microservice`

`go-microservice` listens on port `8080` locally (or `X_ZOHO_CATALYST_LISTEN_PORT` / `PORT` on Zoho Catalyst) and serves synchronous HTTP calls from `fastify-backend`.

```mermaid
flowchart LR
  FB["fastify-backend (:4000)"] -->|"Sync HTTP POST /internal/v1/logs"| GO["go-microservice (:8080)"]
  GO -->|"chi + middleware"| SVC["internal/service/log_service.go"]
  SVC -->|"gocql"| CS["Apache Cassandra (:9042)"]
  SVC -->|"go-redis/v9"| RD["Redis (:6379)"]
```

## Package Layout
- `main.go` — Server bootstrap & graceful shutdown.
- `internal/config/` — `config.go`, `cassandra.go`, `redis.go`.
- `internal/middleware/` — `internal_auth.go`, `request_id.go`.
- `internal/handler/` — `health_handler.go`, `log_handler.go`.
- `internal/service/` — `log_service.go`, `sanitizer.go`.
- `internal/repository/` — `schema_init.go`, `log_repo.go`.
- `internal/model/` — `log_event.go`, `query.go`.
