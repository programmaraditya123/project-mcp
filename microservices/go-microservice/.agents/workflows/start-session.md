# Start Session Workflow — `go-microservice`

1. Read `microservices/go-microservice/AGENTS.md` and root `AGENTS.md`.
2. Read `.agents/rules/coding-standards.md` (**40–80 lines** per `.go` file, `chi` + `gocql`).
3. Read `.agents/memory/CURRENT_STATE.md`, `TASK_TRACKER.md`, and `KNOWN_ISSUES.md`.
4. Ensure Cassandra (`:9042`) and Redis (`:6379`) are reachable for local integration runs.
5. Implement task, run `go vet ./...` and `go test ./...`, check `.go` line counts (40–80 lines), and update `.agents/memory/`.
