# Current State — `frontend`

**Last Updated:** 2026-12-14
**Phase:** Universal MCP Connections Dashboard + Auth Discovery / OAuth 2.1 UI + Krutrim SSE streaming chat implemented.

## Implemented Files (all 40–80 lines for `.ts`/`.tsx`)
- `.env.example`, `next.config.ts` (rewrites `/api/v1/:path*` and `/api/mcp/:path*` + COOP header), `app/globals.scss`, `app/layout.tsx`, `app/login/page.tsx`, `app/page.tsx`
- `types/`: `auth.types.ts`, `chat.types.ts`, `mcp.types.ts`
- `stores/`: `authStore.ts`, `chatStore.ts`
- `lib/sseParser.ts`
- `services/`: `apiClient.ts`, `authService.ts`, `chatService.ts`, `mcpService.ts`
- `hooks/`: `useAuth.ts`, `useUsernameCheck.ts`, `useChat.ts`, `useMcpServers.ts`
- `components/icons/`: `BrandIcons.tsx`, `StatusIcons.tsx`, `ChatIcons.tsx`
- `components/auth/`: `GoogleSignInButton.tsx`, `UsernameSetupModal.tsx`, `AuthCard.tsx`, `LoginScreen.tsx` (+ `.module.scss`)
- `components/chat/`: `ModelSwitcher.tsx`, `ToolCallCard.tsx`, `ChatMessageList.tsx`, `ChatComposer.tsx`, `ActivityLogDrawer.tsx` (+ `.module.scss`)
- `components/mcp/`: `mcpFormUtils.ts`, `McpAuthFields.tsx`, `McpServerModal.tsx`, `McpServerDetails.tsx`, `McpServersDrawer.tsx` (+ `.module.scss`)
- `components/workspace/`: `WorkspaceSidebar.tsx`, `WorkspaceShell.tsx`, `HomeScreen.tsx` (+ `.module.scss`)
- `tests/`: `auth/authStore.test.ts`, `auth/apiClient.test.ts`, `chat/chatStore.test.ts`, `mcp/mcpService.test.ts`

## Pending
- Add end-to-end Playwright UI tests against live AppSail backends
