# Architectural Decisions — `go-microservice`

- **GO-ADR-001 (`chi` Router):** Use `go-chi/chi/v5` because it stays idiomatic to stdlib `net/http`, supports clean middleware chaining, and keeps handler files compact (40–80 lines).
- **GO-ADR-002 (`gocql` Direct Ownership):** Centralize all Apache Cassandra connections, keyspace bootstrap, and CQL inserts/queries inside `go-microservice` (`internal/repository/`).
- **GO-ADR-003 (Synchronous HTTP Log Endpoint):** `fastify-backend` submits logs synchronously to `POST /internal/v1/logs` with a short timeout instead of maintaining a separate Kafka/RabbitMQ cluster.
- **GO-ADR-004 (Date & User Partitioning):** Partition `auth_logs` by `event_date` and `mcp_tool_logs` by `user_id` with `timeuuid` clustering (`DESC`) to avoid unbounded wide partitions and speed recent lookups.
- **GO-ADR-005 (Zoho Catalyst Deployment):** Compile a static Go binary (`CGO_ENABLED=0`) for Zoho Catalyst AppSail listening on `X_ZOHO_CATALYST_LISTEN_PORT` / `PORT`.
