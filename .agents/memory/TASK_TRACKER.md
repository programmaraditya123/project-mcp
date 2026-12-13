# Monorepo Task Tracker

## Completed
- [x] Defined 4-service responsibility split and synchronous HTTP/SSE communication model
- [x] Created root `AGENTS.md` and `.agents/` configuration across root and all 4 services (no Docker)
- [x] Built `fastify-backend` Google-only auth + RedisBloom + Neon PostgreSQL + Cassandra log forwarding
- [x] Built `frontend` auth API integration and Gemini/Claude/ChatGPT-style auth & workspace UI

## Up Next
- [ ] Populate `fastify-backend/.env` and `frontend/.env.local` with Google Client ID, Neon DB URL, and Redis URL
- [ ] Implement `go-microservice` Cassandra keyspace init & `/internal/v1/logs` ingestion endpoint
- [ ] Implement `fastapi-microservice` pluggable Krutrim LLM adapter & SSE streaming endpoint
- [ ] Build `frontend` chat streaming + MCP tool execution UI
