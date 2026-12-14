# Current State — `frontend`

**Last Updated:** 2026-12-14
**Phase:** Google-only Auth + Krutrim SSE streaming chat, runtime model switcher, MCP tool cards, and Cassandra logs UI implemented.

## Implemented Files (all 40–80 lines for `.ts`/`.tsx`)
- `.env.example`, `next.config.ts`, `app/globals.scss`, `app/layout.tsx`, `app/login/page.tsx`, `app/page.tsx`
- `types/`: `auth.types.ts`, `chat.types.ts`
- `stores/`: `authStore.ts`, `chatStore.ts`
- `lib/sseParser.ts`
- `services/`: `apiClient.ts`, `authService.ts`, `chatService.ts`
- `hooks/`: `useAuth.ts`, `useUsernameCheck.ts`, `useChat.ts`
- `components/icons/`: `BrandIcons.tsx`, `StatusIcons.tsx`, `ChatIcons.tsx`
- `components/auth/`: `GoogleSignInButton.tsx`, `UsernameSetupModal.tsx`, `AuthCard.tsx`, `LoginScreen.tsx` (+ `.module.scss`)
- `components/chat/`: `ModelSwitcher.tsx`, `ToolCallCard.tsx`, `ChatMessageList.tsx`, `ChatComposer.tsx`, `ActivityLogDrawer.tsx` (+ `.module.scss`)
- `components/workspace/`: `WorkspaceShell.tsx`, `HomeScreen.tsx` (+ `.module.scss`)
- `tests/`: `auth/authStore.test.ts`, `auth/apiClient.test.ts`, `chat/chatStore.test.ts`

## Pending
- Add custom user-configured MCP server management UI (`MCPServerList`, `MCPServerModal`)
