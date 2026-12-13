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

## Planned Chat & MCP (`modules/chat/`, `modules/mcp/`)
- `GET /conversations` / `POST /conversations` / `DELETE /conversations/:id`
- `POST /conversations/:id/messages` → `text/event-stream`
- `GET /mcp/servers` / `POST /mcp/servers` / `POST /mcp/tools/execute`

## Internal Outbound Contracts
- `POST ${FASTAPI_URL}/internal/v1/chat/stream`
- `POST ${GO_LOG_URL}/internal/v1/logs`
