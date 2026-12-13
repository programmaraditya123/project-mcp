# AI Agent Instructions — `go-microservice`

You are working on **`microservices/go-microservice`**, the Go log-ingestion, Cassandra storage, and high-concurrency worker service for **Project-MCP** (port `8080`, deployed on **Zoho Catalyst**).

## Before Starting Any Task
1. Read `.agents/rules/architecture-rules.md`, `coding-standards.md`, `security-rules.md`, and `testing-rules.md`.
2. Read `.agents/docs/TECH_STACK.md`, `DATABASE_SCHEMA.md`, and `API_DOCUMENTATION.md`.
3. Read `.agents/memory/CURRENT_STATE.md` and `TASK_TRACKER.md`.
4. Inspect `main.go` and `internal/` packages before modifying code.

## Non-Negotiable Constraints
- **File size limit:** Every `.go` file MUST be strictly between **40 and 80 lines**. Split handlers, services, Cassandra repositories, models, and config cleanly.
- **Approved stack:** Go 1.23+, `chi` (`go-chi/chi/v5`), `gocql` (Apache Cassandra), `go-redis/v9`, stdlib `testing` (`go test`).
- **Role:** Owns Apache Cassandra schema initialization, structured auth/MCP/API log ingestion, log queries, and lightweight worker/rate-limit endpoints called synchronously by `fastify-backend` (`:4000`).

## After Completing Any Task
1. Run `go vet ./...` and `go test ./...`.
2. Verify all modified `.go` files are **40–80 lines**.
3. Update `.agents/memory/TASK_TRACKER.md`, `CURRENT_STATE.md`, and `CHANGELOG.md`.
