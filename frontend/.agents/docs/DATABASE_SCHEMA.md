# Client State Schema — `frontend`

`frontend` has no direct database access; persistent data lives in Neon PostgreSQL via `fastify-backend`. Client state is managed in Zustand (`stores/`).

## Zustand Stores
- **`authStore.ts`:** `user` (`id`, `username`, `email`), `accessToken`, `isAuthenticated`, `isLoading`, `setAuth()`, `clearAuth()`.
- **`chatStore.ts`:** `conversations[]`, `activeConversationId`, `messagesByConvId`, `isStreaming`, `activeToolCalls[]`, `appendToken()`, `upsertToolCall()`.
- **`uiStore.ts`:** `sidebarOpen`, `theme` (`light` | `dark` | `system`), `selectedModel`, `activeModal`.
