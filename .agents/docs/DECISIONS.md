# Architectural Decisions Record (Monorepo)

- **ADR-001 (4-Service Split):** `frontend` handles UI; `fastify-backend` owns Auth, Neon, RedisBloom, and MCP host; `fastapi-microservice` owns LLM orchestration; `go-microservice` owns Cassandra log ingestion and high-concurrency workers.
- **ADR-002 (Synchronous Inter-Service Calls):** Services communicate synchronously via HTTP/REST (JSON) and SSE streaming. Avoids message-broker complexity while preserving low-latency streaming.
- **ADR-003 (Auth Dedupe & Storage):** Use RedisBloom (`ioredis`) for O(1) duplicate-username pre-checks backed by Neon PostgreSQL (`@neondatabase/serverless`) as source of truth, with `argon2` + JWT.
- **ADR-004 (Cassandra Log Ownership):** Auth, MCP, and API logs are shipped synchronously from `fastify-backend` to `go-microservice`, which writes to Apache Cassandra via `gocql`.
- **ADR-005 (Frontend Styling & Aesthetic):** Next.js 16 App Router styled with Sass `.module.scss` and custom SVG icons (no Tailwind/icon packs), following a Gemini/Claude/ChatGPT conversational UI.
- **ADR-006 (Pluggable Krutrim LLM Layer):** `fastapi-microservice` uses Krutrim by default behind a strict abstract adapter interface (`BaseLLMAdapter`) so models/providers can be swapped via config without refactoring callers.
- **ADR-007 (40–80 Line Code Constraint):** All `.js`, `.ts`, `.py`, and `.go` files must stay strictly between 40 and 80 lines to enforce small, single-purpose modules.
- **ADR-008 (Deployment Split & No Docker):** `frontend` deploys manually on Vercel; `fastify-backend`, `fastapi-microservice`, and `go-microservice` deploy natively on Zoho Catalyst. Do not use Docker or `docker-compose.yml` anywhere in the project.
