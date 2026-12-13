# Project-MCP — Root AI Agent Instructions

You are working in the **Project-MCP** monorepo: a Gemini/Claude/ChatGPT-style AI chat application for discovering and executing Model Context Protocol (MCP) tools.

## Repository Layout
- `frontend/` — Next.js 16 + React 19 + TS + `.module.scss` + custom SVG icons (Vercel, port `3000`)
- `fastify-backend/` — Pure TS Fastify gateway, Auth (RedisBloom + Neon), MCP host (Zoho Catalyst, port `4000`)
- `microservices/fastapi-microservice/` — Python FastAPI + `pip`, pluggable Krutrim LLM engine & Python MCP (Zoho Catalyst, port `8000`)
- `microservices/go-microservice/` — Go + `chi` + `gocql` Cassandra log ingestion & workers (Zoho Catalyst, port `8080`)

## Mandatory Rules Before Coding
1. Read `.agents/rules/architecture-rules.md`, `.agents/rules/coding-standards.md`, and `.agents/rules/security-rules.md` at both root and the target service folder.
2. Read the target service's `.agents/memory/CURRENT_STATE.md` and `.agents/memory/TASK_TRACKER.md`.
3. Never invent unapproved frameworks, ORMs, or inter-service brokers, and **never use Docker** (`Dockerfile` or `docker-compose.yml` — run natively locally and deploy to Vercel / Zoho Catalyst).
4. Keep every `.js`, `.ts`, `.py`, and `.go` source file strictly between **40 and 80 lines**.

## After Completing Any Task
1. Run the service's test suite (`vitest`, `pytest`, or `go test`).
2. Verify all modified `.js`/`.ts`/`.py`/`.go` files are **40–80 lines**.
3. Update `.agents/memory/TASK_TRACKER.md`, `CURRENT_STATE.md`, and `CHANGELOG.md`.
