# Requirements — `go-microservice`

## Functional Requirements
1. **Keyspace & Table Bootstrap (`schema_init.go`):**
   - Idempotently create Cassandra keyspace `project_mcp_logs` and log tables on startup (`CREATE KEYSPACE IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`).
2. **Synchronous Log Ingestion:**
   - Accept single or batched log events (`auth`, `mcp_tool`, `api_error`) from `fastify-backend`, redact sensitive fields, and insert into Cassandra via `gocql`.
3. **Time-Series Log Retrieval:**
   - Query logs by `event_date` or `user_id` with bounded `limit` and pagination state.

## Non-Functional Requirements
- Every `.go` file strictly **40–80 lines**.
- Sub-15 ms p95 ingest handler latency; explicit `context.WithTimeout` on every `gocql` query.
- Graceful shutdown draining in-flight HTTP requests before closing `gocql.Session`.
