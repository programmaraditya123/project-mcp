---
name: feature-development
description: >-
  Use this skill when adding Cassandra log tables, endpoints, or background
  workers in go-microservice.
---

# Feature Development — `go-microservice`

1. **Layering (40–80 lines per `.go` file):**
   - `internal/model/` — Add typed DTOs.
   - `internal/repository/` — Add idempotent CQL table DDL in `schema_init.go` and parameterized queries in `*_repo.go`.
   - `internal/service/` — Add validation, redaction (`sanitizer.go`), and business rules.
   - `internal/handler/` — Mount thin `chi` handlers under `/internal/v1/` protected by `internal_auth.go`.
2. **Verify:**
   - Write `*_test.go` unit tests with mocked repository interfaces (40–80 lines).
   - Run `go vet ./...` and `go test ./...`, verify `.go` line counts, and update `.agents/memory/`.
