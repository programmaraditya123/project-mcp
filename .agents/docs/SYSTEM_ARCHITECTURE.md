# System Architecture — Project-MCP

Project-MCP is a 4-service conversational AI platform for discovering and executing Model Context Protocol (MCP) tools.

```mermaid
flowchart LR
  U["User Browser"] -->|"HTTPS / SSE"| FE["frontend (Next.js 16, :3000) [Vercel]"]
  FE -->|"REST + SSE"| GW["fastify-backend (Fastify TS, :4000) [Zoho Catalyst]"]
  GW -->|"BF.EXISTS / BF.ADD"| RD["Redis Stack / RedisBloom"]
  GW -->|"SQL (@neondatabase/serverless)"| PG["Neon PostgreSQL"]
  GW -->|"MCP (stdio / HTTP / SSE)"| MCP["External / Internal MCP Servers"]
  GW -->|"Sync HTTP + SSE"| PY["fastapi-microservice (Python, :8000) [Zoho Catalyst]"]
  PY -->|"Pluggable Adapter"| LLM["Krutrim / Swappable LLM APIs"]
  GW -->|"Sync HTTP"| GO["go-microservice (Go chi, :8080) [Zoho Catalyst]"]
  GO -->|"gocql"| CS["Apache Cassandra (Logs)"]
```

## Request Flows
- **Username Availability / Signup:** `frontend` → `fastify-backend` → RedisBloom (`BF.EXISTS`) → if `0`, fast-pass available; if `1`, confirm against Neon PostgreSQL → insert user + `BF.ADD` → sync HTTP log to `go-microservice` → Cassandra.
- **Chat + MCP Tool Loop:** `frontend` → `fastify-backend` (auth + conversation load from Neon) → sync HTTP/SSE to `fastapi-microservice` (Krutrim LLM adapter decides tool call) → `fastify-backend` executes MCP tool via `@modelcontextprotocol/sdk` → streams final answer back to `frontend` → logs execution via `go-microservice` to Cassandra.
