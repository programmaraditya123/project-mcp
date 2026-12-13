# Architecture Rules — `frontend`

## Core Responsibilities
- Render the Gemini/Claude/ChatGPT-style conversational workspace for Project-MCP on port `3000`.
- Manage client auth state (in-memory access token + HTTP-only refresh cookie via `fastify-backend`), signup username availability checks, and protected routes.
- Render streaming assistant responses (SSE) with Markdown, syntax-highlighted code blocks (`shiki`), and live MCP tool-call/result cards.
- Provide MCP server configuration UI (metadata only; credentials stay server-side).

## Directory Layout (directly under `frontend/`)
- `app/` — Next.js App Router pages, layouts, and route-level `.module.scss` files.
- `components/` — Modular UI pieces (`chat/`, `sidebar/`, `mcp/`, `auth/`, `icons/` for custom SVGs).
- `hooks/` — Custom React hooks (`useChatStream.ts`, `useAuth.ts`, `useUsernameCheck.ts`).
- `services/` — Typed `fetch`/SSE API clients targeting `fastify-backend` only.
- `stores/` — Zustand state stores (`authStore.ts`, `chatStore.ts`, `uiStore.ts`).
- `lib/` & `types/` — Formatters, SSE parser, and shared TypeScript interfaces.

## Boundary Rules
- **Never** import DB drivers (`@neondatabase/serverless`, `ioredis`, `gocql`), MCP SDKs, or LLM keys into `frontend`.
- **Never** call `fastapi-microservice` (`:8000`) or `go-microservice` (`:8080`) directly.
