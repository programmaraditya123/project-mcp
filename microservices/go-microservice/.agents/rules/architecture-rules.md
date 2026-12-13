# Architecture Rules — `go-microservice`

## Core Responsibilities
- Serve synchronous internal HTTP endpoints on port `8080` for `fastify-backend` (`:4000`).
- Own **Apache Cassandra** (`gocql`) connection pooling, keyspace/table bootstrap, and high-throughput auth/MCP/API log writes and queries.
- Provide optional Redis (`go-redis/v9`) telemetry/rate-limit helpers and background batching workers.

## Directory Layout
- `main.go` — Config load, Cassandra/Redis init, `chi` router setup, graceful shutdown.
- `internal/config/` — Env configuration (`config.go`), Cassandra session factory (`cassandra.go`), Redis client (`redis.go`).
- `internal/model/` — Log event structs and request/response DTOs (`log_event.go`, `query.go`).
- `internal/repository/` — `gocql` queries and keyspace/table migrations (`log_repo.go`, `schema_init.go`).
- `internal/service/` — Validation, sanitization, and batching/ingest logic (`log_service.go`).
- `internal/handler/` — `chi` HTTP handlers (`health_handler.go`, `log_handler.go`).
- `internal/middleware/` — `x-internal-secret` auth & `x-request-id` middleware.

## Boundary Rules
- Never connect to Neon PostgreSQL or call Krutrim/LLM APIs directly.
- Handlers never execute raw `gocql` queries directly; always call `service` → `repository`.
