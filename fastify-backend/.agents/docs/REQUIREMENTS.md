# Requirements — `fastify-backend`

## Functional Requirements
1. **Auth & Fast Username Check:**
   - `POST /api/v1/auth/register` — checks Bloom filter → confirms in Neon → hashes password with Argon2 → inserts user → updates Bloom filter (`BF.ADD`) → logs event to Cassandra via `go-microservice`.
   - `GET /api/v1/auth/check-username?username=...` — returns fast availability using RedisBloom + Neon confirmation on positive Bloom hits.
   - `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`.
2. **MCP Server & Tool Management:**
   - Register, update, test, and remove per-user MCP server configurations in Neon.
   - Discover available tools via `@modelcontextprotocol/sdk` and execute validated tool calls with timeouts.
3. **Chat & Streaming Orchestration:**
   - Create/list/delete conversations and messages in Neon.
   - Stream prompts + available MCP tools to `fastapi-microservice` (`:8000`) via sync HTTP/SSE and handle tool-call roundtrips.
4. **Audit & Telemetry Logging:**
   - Emit structured auth, MCP tool execution, and error events to `go-microservice` (`:8080`) without exposing secrets.

## Non-Functional Requirements
- Every `.ts` file strictly **40–80 lines**.
- Auth username pre-check p95 < 10 ms via RedisBloom; Neon queried only on Bloom positive (`1`).
- Explicit timeouts on all outbound HTTP (`fastapi-microservice`, `go-microservice`) and MCP tool calls.
