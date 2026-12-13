# Coding Standards — `go-microservice`

## Strict 40–80 Line Rule
- **Every `.go` file MUST be 40–80 lines (inclusive).**
- Keep files modular by splitting `repository` (schema init vs read/write queries), `handler` (health vs logs), and `model` structs into separate focused files.

## Go Conventions
- Go 1.23+, formatted with `gofmt`, checked with `go vet ./...`.
- Pass `context.Context` as the first parameter to all service and `gocql` repository methods, honoring request timeouts.
- Wrap errors with context (`fmt.Errorf("insert auth log: %w", err)`) and never ignore returned errors.
- Use structured JSON logging (`log/slog`) with `request_id` correlation; support graceful HTTP shutdown on `SIGINT`/`SIGTERM`.
