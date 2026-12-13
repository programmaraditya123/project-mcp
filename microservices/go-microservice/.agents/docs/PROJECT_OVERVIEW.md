# Project Overview — `go-microservice`

`go-microservice` is the high-throughput Go service in **Project-MCP** responsible for **Apache Cassandra** log ingestion, audit/telemetry querying, and lightweight concurrency workers (port `8080`, deployed on **Zoho Catalyst**).

## Core Responsibilities
1. **Cassandra Schema & Log Ingestion:** Receives synchronous HTTP log payloads from `fastify-backend` (`:4000`) — auth events (`REGISTER`, `LOGIN`, `BLOOM_HIT`), MCP tool executions, and API error/latency telemetry — and persists them efficiently via `gocql`.
2. **Audit Log Queries:** Exposes filtered time-series log queries (`user_id`, `event_date`, `category`) back to `fastify-backend`.
3. **Telemetry & Rate-Limit Helpers:** Optional `go-redis/v9` counters/health monitoring without blocking Node.js or Python event loops.
