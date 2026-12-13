# Testing Rules — `go-microservice`

## Framework & Commands
- Runner: Go standard `testing` (`go test ./...`, `go test -race ./...`) and `go vet ./...`.

## Test Standards
- Place `*_test.go` files next to the package under test (`internal/handler/log_handler_test.go`, `internal/service/log_service_test.go`).
- Keep every `*_test.go` file strictly **40–80 lines**.
- Define small repository interfaces in `internal/service/` so unit tests can mock Cassandra `gocql` writes cleanly without a live Cassandra node.
- Test `httptest.NewRequest` / `chi` routing, `x-internal-secret` rejection (`401`), secret-field redaction before persistence, and validation errors (`400`).
