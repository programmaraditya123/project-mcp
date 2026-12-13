# API Client Contract — `frontend`

All requests go to `${NEXT_PUBLIC_API_URL}` (local default: `http://localhost:4000/api/v1`) with `credentials: "include"` and `Authorization: Bearer <accessToken>` when authenticated.

## Service Modules (`services/`)
- **`authService.ts`:**
  - `signInWithGoogle(credential)` → `POST /auth/google`
  - `checkUsername(username)` → `GET /auth/check-username?username=...`
  - `setUsername(username)` → `POST /auth/username`
  - `refresh()` → `POST /auth/refresh`
  - `logout()` / `getMe()` → `POST /auth/logout` / `GET /auth/me`
- **`chatService.ts`:** (planned) conversations & SSE chat streaming
- **`mcpService.ts`:** (planned) MCP server & tool management
