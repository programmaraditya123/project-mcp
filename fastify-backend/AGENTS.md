# AI Agent Instructions — `fastify-backend`

You are working on **`fastify-backend`**, the core API gateway, authentication authority, Neon PostgreSQL owner, RedisBloom deduplication layer, and MCP host for **Project-MCP** (port `4000`, deployed on **Zoho Catalyst**).

## Before Starting Any Task
1. Read `.agents/rules/architecture-rules.md`, `coding-standards.md`, `security-rules.md`, and `testing-rules.md`.
2. Read `.agents/docs/TECH_STACK.md`, `AUTHENTICATION.md`, and `DATABASE_SCHEMA.md`.
3. Read `.agents/memory/CURRENT_STATE.md`, `TASK_TRACKER.md`, and `KNOWN_ISSUES.md`.
4. Inspect existing files in `config/`, `plugins/`, and `modules/` before modifying code.

## Non-Negotiable Constraints
- **Pure TypeScript only:** Migrate the 3 existing 0-byte `.js` stubs (`modules/auth/auth.controller.js`, `auth.routes.js`, `auth.schema.js`) to `.ts`.
- **File size limit:** Every `.ts` (and any `.js`) file MUST be **40–80 lines**. Split controllers, services, repositories, schemas, Bloom logic, and types into focused files.
- **Approved stack:** Fastify, `@neondatabase/serverless`, `ioredis` (RedisBloom), `@modelcontextprotocol/sdk`, `argon2`, `@fastify/jwt`, Zod, `vitest`.
- **Synchronous inter-service calls:** Call `fastapi-microservice` (`:8000`) via HTTP/SSE for LLM turns and `go-microservice` (`:8080`) via HTTP for Cassandra log writes.

## After Completing Any Task
1. Run `npm test` (`vitest`) and TypeScript type-checking (`tsc --noEmit`).
2. Verify all touched `.ts` files are strictly **40–80 lines**.
3. Update `.agents/memory/TASK_TRACKER.md`, `CURRENT_STATE.md`, and `CHANGELOG.md`.
