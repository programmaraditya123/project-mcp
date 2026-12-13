# Development Guide — `go-microservice`

## Setup
1. Go 1.23+ installed; Apache Cassandra (`:9042` native local or managed/Astra DB) and Redis (`:6379`) reachable.
2. Copy `.env.example` to `.env` and set:
   - `PORT=8080`
   - `CASSANDRA_HOSTS=127.0.0.1`
   - `CASSANDRA_PORT=9042`
   - `CASSANDRA_KEYSPACE=project_mcp_logs`
   - `REDIS_URL=redis://localhost:6379`
   - `INTERNAL_SERVICE_SECRET`
3. Initialize modules & fetch deps: `go mod tidy`

## Commands
- `go run main.go` — Start server on `:8080` (bootstraps Cassandra keyspace/tables).
- `go test ./...` — Run unit tests (`go test -race ./...` for race checks).
- `go vet ./...` — Static analysis.
- `CGO_ENABLED=0 go build -o bin/server main.go` — Build deployment binary.
