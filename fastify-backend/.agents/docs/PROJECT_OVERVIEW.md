# Project Overview — `fastify-backend`

`fastify-backend` is the core TypeScript API gateway, authentication server, and Model Context Protocol (MCP) host for **Project-MCP** (a Gemini/Claude/ChatGPT-style conversational workspace for running MCP tools).

## Key Responsibilities
1. **Authentication & Fast Username Dedupe (`modules/auth/`):**
   - Registration, login, token refresh, logout, and `/auth/check-username`.
   - Uses **RedisBloom** (`ioredis`) for sub-millisecond duplicate-username checks before querying **Neon PostgreSQL**.
2. **Persistence (`config/db.ts`, `plugins/database.plugin.ts`):**
   - Stores users, refresh sessions, conversations, messages, and MCP server configs in Neon PostgreSQL.
3. **MCP Host (`modules/mcp/`):**
   - Connects to external/internal MCP servers via `@modelcontextprotocol/sdk`, caches tool metadata, validates inputs, and executes tools securely.
4. **Chat & Streaming Orchestration (`modules/chat/`):**
   - Streams user turns synchronously to `fastapi-microservice` (`:8000`) and relays SSE tokens and tool calls to `frontend` (`:3000`).
5. **Audit & Activity Logging (`modules/logs/`):**
   - Emits structured auth, MCP, and API logs synchronously to `go-microservice` (`:8080`) for Apache Cassandra storage.
