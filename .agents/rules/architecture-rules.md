# Monorepo Architecture Rules

## Service Boundaries
1. **`frontend`** communicates **only** with `fastify-backend` via HTTP/REST and SSE. Never call `fastapi-microservice`, `go-microservice`, Neon, Redis, or Cassandra directly from the frontend.
2. **`fastify-backend`** is the sole public API gateway, auth authority, Neon PostgreSQL owner, RedisBloom owner, and MCP host/permission gate.
3. **`microservices/fastapi-microservice`** owns LLM orchestration (Krutrim via pluggable adapter), prompt/context assembly, and Python MCP tools. Called synchronously by `fastify-backend` over HTTP/SSE.
4. **`microservices/go-microservice`** owns Apache Cassandra log writes/queries (`gocql`) and high-concurrency telemetry/rate-limit workers. Called synchronously by `fastify-backend` over HTTP.

## Inter-Service Communication
- Use **synchronous HTTP/REST (JSON)** and **Server-Sent Events (SSE)** for streaming AI responses.
- Do not introduce Kafka, RabbitMQ, NATS, or gRPC without updating `.agents/docs/DECISIONS.md`.
- Every inter-service call must include a request/correlation ID header (`x-request-id`) and explicit timeouts.

## Database & State Ownership
- **Neon PostgreSQL (`@neondatabase/serverless`)**: Source of truth for users, sessions, conversations, messages, and MCP server configs (owned by `fastify-backend`).
- **Redis Stack / RedisBloom (`ioredis`)**: Fast duplicate-username Bloom filter (`BF.EXISTS`/`BF.ADD`), caching, and rate-limit state (owned by `fastify-backend`, optionally shared with Go via `go-redis`).
- **Apache Cassandra (`gocql`)**: Append-only audit, auth, MCP tool execution, and latency logs (written/queried by `go-microservice`).
