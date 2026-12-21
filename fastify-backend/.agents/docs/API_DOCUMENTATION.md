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
- `GET /chat/tools` → built-in FastAPI tools catalog
- `POST /chat/stream` → SSE stream proxied synchronously from `fastapi-microservice`
- `GET /chat/logs?limit=25` → per-user Q&A and tool execution audit logs (separate from conversation history)
- `GET /chat/conversations?limit=50` → list user's stored conversations from Astra DB / Cassandra ordered by pinned + `updated_at`
- `GET /chat/conversations/:conversationId` → fetch a single conversation and its ordered message history
- `PATCH /chat/conversations/:conversationId` `{ title?, pinned? }` → rename or pin/unpin a conversation
- `DELETE /chat/conversations/:conversationId` → delete a conversation and its stored messages
