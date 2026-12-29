# Monorepo Current State

**Last Updated:** 2026-12-29
**Phase:** Voice auth removed across `frontend/`, `fastify-backend/`, and `microservices/fastapi-microservice/`; auth now uses Google and Telegram Phone (IN/US/CA), alongside Cassandra-backed chat and the zero-token Chat Gateway.

## Status by Service
- **`frontend/`**: TokenlessAI (`tokenlessai.vidorahub.in`) responsive chat workspace wired to `/api/v1/chat/send` (showing zero-token gateway tool routing badges), `/profile` and `/settings` pages, and green `/auth` portal with **Google** and **Phone (Telegram)** tabs.
- **`fastify-backend/`**: Fastify gateway with `plugins/` (`neondb`, `redis`, `bloom`, `jwt`), `modules/auth/` (Google + Telegram phone OTP), and chat proxy bridge (`modules/proxy/fastapi.client.ts`, `modules/chat/chat.routes.ts`) enforcing `x-internal-secret` and `x-request-id`.
- **`microservices/fastapi-microservice/`**: Modular architecture under `app/` with `core/` (`config`, `security`, high-throughput `cassandra_store` via Astra DB Data API), `modules/gateway/` (zero-token tool router + dynamic tool registry with `pdf.merge`/`split`/`compress`/`doc.summarize`), and `modules/chat/` (Krutrim pluggable LLM adapter + Cassandra batch writes).
- **`microservices/go-microservice/`**: Production-grade Go 1.24 + `chi/v5` + `godotenv` HTTP server (`main.go`, `server.go`, `config.go`, `config_load.go`, `env_helpers.go`, `middleware_http.go`, `middleware_log.go`) with `.env`/`.env.example`, Catalyst AppSail port resolution, validation for port and Cassandra/Astra/internal credentials, structured JSON `slog` logging, `x-request-id` correlation, security headers, panic recovery, constant-time internal auth middleware, and graceful shutdown. Exposes `/`, `/health`, `/api/v1/health`, `/api/v1/live`, and `/api/hello`. Verified `go vet`, `go test ./...`, `go build`, and 40–80 line counts across all 10 `.go` files.
