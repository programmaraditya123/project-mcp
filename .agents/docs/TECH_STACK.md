# Monorepo Technology Stack (Locked)

| Layer | Technology | Port / Host | Deployment |
|---|---|---|---|
| **Frontend** | Next.js 16.5, React 19, TypeScript 5, `.module.scss`, custom SVG icons, Zustand, `fetch`/SSE, `react-markdown`, `remark-gfm`, `shiki` | `:3000` | Vercel (manual connect) |
| **API Gateway / Auth / MCP Host** | Fastify (Pure TypeScript), `@neondatabase/serverless`, `ioredis` (RedisBloom), `@modelcontextprotocol/sdk`, `argon2`, `@fastify/jwt`, Zod | `:4000` | Zoho Catalyst |
| **AI / LLM Microservice** | Python 3.12+, `pip`, FastAPI, Pydantic v2, `httpx`, `uvicorn`, Python `mcp` SDK, **Krutrim** (pluggable LLM adapter) | `:8000` | Zoho Catalyst |
| **Log & Worker Microservice** | Go 1.23+, `chi`, `gocql`, `go-redis/v9` | `:8080` | Zoho Catalyst |
| **Primary Database** | Neon PostgreSQL (users, sessions, chats, messages, MCP configs) | Cloud | Neon |
| **Fast Dedupe / Cache** | Redis Stack / RedisBloom (`BF.EXISTS`, `BF.ADD`, rate limits) | `:6379` | Native local / Redis Cloud |
| **Audit & Event Logs** | Apache Cassandra (auth events, MCP tool logs, API telemetry) | `:9042` | Native local / Managed (Astra DB) |
| **Inter-Service Protocol** | Synchronous HTTP/REST (JSON) + SSE streaming | Internal | — |
| **Testing** | `vitest` (TS/Next), `pytest` (Python), `go test` (Go) | — | CI / Local |
