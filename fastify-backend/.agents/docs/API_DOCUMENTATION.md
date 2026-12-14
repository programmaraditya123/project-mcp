# API Documentation — `fastify-backend`

Base URL: `http://localhost:4000/api/v1` (or Zoho Catalyst base URL)

## Health
- `GET /health` → `{ status: "ok", neon: "ok" | "error", redis: "ok" | "error" }`

## Auth (`modules/auth/auth.routes.ts` — Google-Only OAuth)
- `POST /auth/google` `{ credential: string }` → `200` `{ user, accessToken, needsUsername }` + `Set-Cookie: refreshToken`
- `GET /auth/check-username?username=<str>` → `200` `{ available: boolean, source: "bloom" | "db" | "invalid" }`
- `POST /auth/username` (Bearer JWT) `{ username: string }` → `200` `{ user }`
- `POST /auth/refresh` (HTTP-only cookie) → `200` `{ user, accessToken }` + rotated cookie
- `POST /auth/logout` (HTTP-only cookie) → `204`
- `GET /auth/me` (Bearer JWT) → `200` `{ user }`

## AI Chat, Model Switcher & Conversation History (`modules/chat/chat.routes.ts`, Bearer JWT)
- `GET /chat/models` → active provider/model & Krutrim model catalog
- `POST /chat/models/select` `{ provider, model }` → switch default AI model at runtime
- `GET /chat/tools` → built-in + user's enabled MCP server tools
- `POST /chat/stream` → SSE stream proxied synchronously from `fastapi-microservice` with user's enabled external MCP tools & callback URL
- `GET /chat/logs?limit=25` → per-user Q&A and MCP tool execution audit logs (separate from conversation history)
- `GET /chat/conversations?limit=50` → list user's stored conversations from Astra DB / Cassandra ordered by pinned + `updated_at`
- `GET /chat/conversations/:conversationId` → fetch a single conversation and its ordered message history
- `PATCH /chat/conversations/:conversationId` `{ title?, pinned? }` → rename or pin/unpin a conversation
- `DELETE /chat/conversations/:conversationId` → delete a conversation and its stored messages

## MCP Servers & Tool Calling (`modules/mcp/mcp.routes.ts`, Bearer JWT unless noted)
- `GET /mcp/servers` → list user's MCP server configs (masked auth status, never secrets) and discovered tools
- `POST /mcp/servers` → register & authenticate a remote MCP server, encrypt credentials, and auto-discover tools via `@modelcontextprotocol/sdk`
- `PATCH /mcp/servers/:id` → update name, URL, transport, auth credentials, or enabled toggle
- `POST /mcp/servers/:id/discover` → connect via `@modelcontextprotocol/sdk`, test auth, and refresh `discovered_tools`
- `POST /mcp/servers/:id/execute` `{ toolName, arguments }` → validate arguments & execute one MCP tool directly
- `DELETE /mcp/servers/:id` → delete user-owned MCP server
- `POST /mcp/internal/execute` (`x-internal-secret`) → internal callback invoked by `fastapi-microservice` when Krutrim requests a user's external MCP tool
- `POST|GET|DELETE /mcp/demo/video` (Bearer token `demo-video-token`) → built-in Streamable HTTP demo MCP server exposing `find_your_videos`, `update_video_tags`, and `update_video_description`
