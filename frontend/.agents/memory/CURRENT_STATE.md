# Current State — `frontend`

**Last Updated:** 2026-12-21
**Phase:** Branded Favicon & App Icons + ChatGPT-style Chat + Separate Cassandra/Astra Conversation History + `/library` + Collapsed Rail + Light/Dark Mode. External MCP server management and `/plugins` UI removed.

## Implemented Files (all 40–80 lines for `.ts`/`.tsx`)
- `.env.example`, `next.config.ts`, `app/favicon.ico`, `app/icon.svg`, `app/apple-icon.png`, `app/globals.scss`, `app/layout.tsx`, `app/login/page.tsx`, `app/page.tsx`, `app/library/page.tsx`
- `types/`: `auth.types.ts`, `chat.types.ts`
- `stores/`: `authStore.ts`, `chatStore.ts`, `uiStore.ts`
- `lib/`: `sseParser.ts`, `conversationList.ts`, `libraryItems.ts`
- `services/`: `apiClient.ts`, `authService.ts`, `chatService.ts`, `conversationService.ts`
- `hooks/`: `useAuth.ts`, `useUsernameCheck.ts`, `useChat.ts`
- `components/icons/`: `BrandIcons.tsx`, `StatusIcons.tsx`, `ChatIcons.tsx`, `NavIcons.tsx`, `LibraryIcons.tsx`
- `components/theme/`: `ThemeProvider.tsx`, `ThemeToggle.tsx` (+ `.module.scss`)
- `components/auth/`: `GoogleSignInButton.tsx`, `UsernameSetupModal.tsx`, `AuthCard.tsx`, `LoginScreen.tsx` (+ `.module.scss`)
- `components/chat/`: `ModelSwitcher.tsx`, `ToolCallCard.tsx`, `ChatMessageList.tsx`, `ChatComposer.tsx` (+ `.module.scss`)
- `components/library/`: `LibraryView.tsx` (+ `.module.scss`), `LibraryWorkspace.tsx`
- `components/workspace/`: `CollapsedSidebarRail.tsx`, `WorkspaceSidebar.tsx`, `SidebarChats.tsx`, `WorkspaceHeader.tsx`, `WorkspaceShell.tsx`, `HomeScreen.tsx` (+ `.module.scss`)
- `tests/`: `auth/authStore.test.ts`, `auth/apiClient.test.ts`, `chat/chatStore.test.ts`, `ui/uiThemeAndChats.test.ts`

## Pending
- Add end-to-end Playwright UI tests against live AppSail backends
