# Go Microservice — Beginner's Guide & Reference

This service is the **Go HTTP microservice** for `project-mcp` (designed for health checks now, and future Cassandra audit logging and high-concurrency workers).  
If you are new to Go, this README explains **how the server works**, **what every file does**, and **the Go concepts used right here in the code**.

---

## 1. Go Basics (Mapped to This Project)

| Concept | What it means | Where you'll see it here |
|---|---|---|
| **Package** | Every `.go` file in a folder shares the same `package` name. All files in `package main` compile together into one executable binary — no imports needed between sibling files in the same folder. | All `.go` files start with `package main` |
| **Entry point** | Go starts running at `func main()` inside `package main`. | `main.go` |
| **Visibility (Capitalization)** | There are no `public`/`private` keywords. Names starting with an **Uppercase** letter are exported (visible outside the package); **lowercase** names are package-private. | `LoadConfig`, `Config` (exported) vs `envString`, `newRouter` (private) |
| **Structs & JSON tags** | Go has no classes; it uses `struct`s to group data. Backtick tags tell `encoding/json` what key names to use in JSON. | `HealthResponse`, `ErrorResponse` in `server.go` |
| **Methods (receivers)** | Functions attached to a struct using `(c Config)` before the function name. | `c.Validate()`, `c.Addr()`, `c.CassandraConfigured()` in `config.go` |
| **Explicit error handling** | Instead of `try/catch`, functions return `(value, error)`. You check `if err != nil { ... }` immediately. | `LoadConfig`, `envInt`, `run` |
| **`defer`** | Schedules code to run when the surrounding function finishes (great for cleanup and panic recovery). | `defer stop()`, `defer cancel()` in `main.go`; panic recovery in `middleware_log.go` |
| **Goroutines & channels** | `go func() { ... }()` runs work concurrently on a lightweight thread. A channel (`chan error`) safely passes a result back. | Server listener running alongside OS signal handling in `main.go` |
| **`context.Context`** | Carries per-request values (like `request_id`) and cancellation/timeout signals (like shutdown signals). | `main.go`, `middleware_http.go` |
| **`http.Handler` & middleware** | A middleware is a function that wraps an `http.Handler` and returns a new `http.Handler` to run logic before/after a route. | `middleware_http.go`, `middleware_log.go` |
| **Modules (`go.mod` / `go.sum`)** | Go's equivalent of `package.json` and `package-lock.json`. | `go.mod`, `go.sum` |
| **Unit tests (`*_test.go`)** | Any file ending in `_test.go` is automatically discovered by `go test` and excluded from production binaries. | `config_test.go`, `middleware_test.go`, `server_test.go` |

> **Why are the `.go` files split into several small files?**  
> This monorepo enforces a rule that every `.go` file stays strictly between **40 and 80 lines**, keeping each file focused on one job.

---

## 2. Project File Map

```text
microservices/go-microservice/
├── main.go              # Entry point: signal handling, startup, graceful shutdown
├── config.go            # Config structs, Validate(), Addr(), credential helpers
├── config_load.go       # LoadConfig(): reads .env + env vars + timeouts
├── env_helpers.go       # Low-level helpers: loadDotEnvIfExists, envString, envInt, envCSV
├── server.go            # chi router, routes, JSON response helpers, *http.Server builder
├── middleware_http.go   # Request ID, security headers, constant-time internal auth
├── middleware_log.go    # JSON slog logger, request access logging, panic recovery
├── config_test.go       # Tests for .env loading, Catalyst port override, validation
├── middleware_test.go   # Tests for request ID generation and panic hiding
├── server_test.go       # Tests for health routes, headers, 404/405, and auth middleware
├── go.mod               # Module name, Go version (1.24), and dependencies
├── go.sum               # Cryptographic checksums locking dependency versions
├── .env.example         # Template listing all supported environment variables
├── .env                 # Your local dev settings (gitignored — never commit secrets)
└── README.md            # This guide
```

### Purpose of Each File

- **`main.go`** — Starts the program. Listens for `Ctrl+C` (`SIGINT`) or `SIGTERM`, loads configuration, creates the logger and HTTP server, starts serving in a goroutine, and performs a graceful shutdown with a timeout so in-flight requests finish cleanly.
- **`env_helpers.go`** — Reusable helpers for safely reading environment variables:
  - `loadDotEnvIfExists(path)`: loads `.env` using `godotenv` if present (silently skips if missing in production; never overwrites OS env vars).
  - `envString`, `envInt`, `envDurationSeconds`, `envCSV`: trim, parse, and range-check values.
  - `resolvePort()`: prefers `X_ZOHO_CATALYST_LISTEN_PORT`, then `PORT`, then defaults to `8080`.
- **`config.go`** — Defines the shape of all settings (`Config`, `CassandraConfig`, `AstraConfig`) and helper methods:
  - `Validate()`: enforces a strong `INTERNAL_SERVICE_SECRET` when `ENVIRONMENT=production`, and rejects half-configured credentials (e.g., username set without password).
  - `Addr()`: safely formats `host:port` (handles IPv6 too).
  - `CassandraConfigured()` / `AstraConfigured()`: return booleans without exposing secret values.
- **`config_load.go`** — Orchestrates loading `.env`, resolving the port, parsing server timeouts (`loadTimeouts`), assembling `Config`, and calling `cfg.Validate()`.
- **`middleware_http.go`** — HTTP safety and identity middleware:
  - `requestIDMiddleware`: echoes incoming `x-request-id` (if valid and ≤ 128 chars) or generates a random 32-character hex ID, attaching it to both the context and response header.
  - `securityHeadersMiddleware`: sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Cache-Control: no-store`.
  - `internalAuthMiddleware`: reusable secret check using `subtle.ConstantTimeCompare` to prevent timing attacks (returns `401` JSON on failure).
- **`middleware_log.go`** — Observability and fault tolerance:
  - `newLogger(levelName)`: creates a structured JSON `slog` logger writing to stdout.
  - `accessLogMiddleware`: wraps `http.ResponseWriter` (`statusRecorder`) to record the HTTP status code, logging method, path, status, duration (`duration_ms`), and `request_id` — never headers, bodies, or secrets.
  - `recovererMiddleware`: catches unexpected panics, logs them server-side, and returns a clean `500 INTERNAL_ERROR` JSON response without leaking internal details.
- **`server.go`** — Builds the `chi` router (`newRouter`) and configures `*http.Server` (`newHTTPServer`) with `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, `IdleTimeout`, and a 1 MB `MaxHeaderBytes` limit.
- **`*_test.go`** — Automated unit tests using Go's built-in `testing` and `net/http/httptest` packages (no external test framework needed).

---

## 3. How the Server Works (Startup & Request Flow)

```mermaid
flowchart TD
    A["main()"] --> B["signal.NotifyContext (SIGINT, SIGTERM)"]
    B --> C["LoadConfig('.env')"]
    C --> D["Validate port & credentials"]
    D --> E["newLogger(cfg.LogLevel)"]
    E --> F["newRouter(cfg, logger) + newHTTPServer()"]
    F --> G["goroutine: srv.ListenAndServe()"]
    G --> H{"Shutdown signal or listen error?"}
    H -- "OS signal" --> I["srv.Shutdown(timeoutCtx)"]
    H -- "Error" --> J["Log fatal JSON & exit(1)"]
```

When an HTTP request arrives, it passes through the middleware chain in order:

```text
Incoming HTTP Request
  → requestIDMiddleware        (attach/echo x-request-id)
  → securityHeadersMiddleware  (nosniff, DENY, no-store)
  → accessLogMiddleware        (start timer, capture status, log JSON on return)
  → recovererMiddleware        (catch panics -> 500 JSON)
  → Route Handler              (GET /, /health, /api/v1/health, /api/v1/live, /api/hello)
  → JSON Response
```

---

## 4. Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Service health & liveness JSON |
| `GET` | `/health` | Service health & liveness JSON |
| `GET` | `/api/v1/health` | Versioned health check JSON |
| `GET` | `/api/v1/live` | Versioned liveness check JSON |
| `GET` | `/api/hello` | Backward-compatible hello/health route |

Example `200 OK` response:

```json
{
  "status": "ok",
  "service": "go-microservice",
  "environment": "development",
  "message": "your go microservice is live",
  "request_id": "a1b2c3d4e5f6...",
  "cassandra_configured": false,
  "astra_configured": false
}
```

Unknown routes return `404` (`NOT_FOUND`) and unsupported methods return `405` (`METHOD_NOT_ALLOWED`) in consistent JSON format:

```json
{
  "error": "NOT_FOUND",
  "message": "Route not found",
  "request_id": "a1b2c3d4e5f6..."
}
```

---

## 5. Configuration (`.env`)

Copy `.env.example` to `.env` for local development (platform environment variables always override `.env`):

| Variable | Default | Purpose |
|---|---|---|
| `SERVICE_NAME` | `go-microservice` | Name returned in health payloads and logs |
| `ENVIRONMENT` | `development` | Set to `production` to enforce strict secret checks |
| `HOST` | `0.0.0.0` | Network interface to bind |
| `PORT` | `8080` | HTTP port (overridden by `X_ZOHO_CATALYST_LISTEN_PORT`) |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn`, or `error` |
| `READ_TIMEOUT_SECONDS` | `10` | Max time to read request headers/body (`1–300`) |
| `WRITE_TIMEOUT_SECONDS` | `15` | Max time to write response (`1–300`) |
| `IDLE_TIMEOUT_SECONDS` | `60` | Keep-alive idle timeout (`1–300`) |
| `SHUTDOWN_TIMEOUT_SECONDS` | `10` | Max wait for graceful shutdown (`1–300`) |
| `INTERNAL_SERVICE_SECRET` | `""` | Shared internal auth secret (must be ≥ 16 chars and not the dev placeholder in `production`) |
| `CASSANDRA_HOSTS` | `""` | Comma-separated Cassandra nodes (e.g., `127.0.0.1,127.0.0.2`) |
| `CASSANDRA_PORT` | `9042` | Cassandra native protocol port |
| `CASSANDRA_KEYSPACE` | `project_mcp_logs` | Cassandra keyspace name |
| `CASSANDRA_USERNAME` / `CASSANDRA_PASSWORD` | `""` | Must both be set if either is provided |
| `ASTRA_DB_API_ENDPOINT` / `ASTRA_DB_APPLICATION_TOKEN` | `""` | Managed Astra DB credentials (must both be set together) |
| `ASTRA_DB_KEYSPACE` | `project_mcp_logs` | Astra DB keyspace name |
| `REDIS_URL` | `""` | Optional Redis connection URL |

> **Security note:** Never commit real credentials or `.env`. Logs only print booleans (`cassandra_configured`, `astra_configured`, `redis_configured`), never secret values.

---

## 6. Common Commands (Run from `microservices/go-microservice/`)

```powershell
# Start the server locally (reads .env automatically)
go run .

# Run all unit tests with detailed output
go test -v ./...

# Static analysis (catches common bugs and mistakes)
go vet ./...

# Compile a standalone binary
go build -o bin/go-microservice.exe .

# Test the running server (PowerShell)
Invoke-RestMethod http://localhost:8080/health
```

> **Tip for beginners:** Change any `.go` file and run `go test ./...` — Go compiles in milliseconds and gives clear, exact line numbers for any error.
