# Database Schema — `go-microservice` (Apache Cassandra)

Keyspace: `project_mcp_logs` (SimpleStrategy `replication_factor: 1` locally; NetworkTopologyStrategy in production).

## `auth_logs`
```sql
CREATE TABLE IF NOT EXISTS project_mcp_logs.auth_logs (
  event_date date,
  created_at timeuuid,
  user_id text,
  username text,
  action text,
  status text,
  bloom_hit boolean,
  request_id text,
  ip_address text,
  metadata text,
  PRIMARY KEY ((event_date), created_at)
) WITH CLUSTERING ORDER BY (created_at DESC);
```

## `mcp_tool_logs`
```sql
CREATE TABLE IF NOT EXISTS project_mcp_logs.mcp_tool_logs (
  user_id text,
  created_at timeuuid,
  server_id text,
  tool_name text,
  status text,
  latency_ms int,
  request_id text,
  metadata text,
  PRIMARY KEY ((user_id), created_at)
) WITH CLUSTERING ORDER BY (created_at DESC);
```

## `api_error_logs`
- Partitioned by `event_date`, clustered by `created_at DESC` for fast recent error inspection.
