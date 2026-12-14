# Current State — `frontend`

**Last Updated:** 2026-12-14
**Phase:** Separate Cassandra/Astra Conversation History (`Recent · Today`, `Yesterday`, `Previous 7 Days`, `Previous Chats`) + `/library` + `/plugins` + Collapsed Rail + Light/Dark Mode.

## Implemented Files (all 40–80 lines for `.ts`/`.tsx`)
- `.env.example`, `next.config.ts`, `app/globals.scss`, `app/layout.tsx`, `app/login/page.tsx`, `app/page.tsx`, `app/library/page.tsx`, `app/plugins/page.tsx`
- `types/`: `auth.types.ts`, `chat.types.ts`, `mcp.types.ts`
- `stores/`: `authStore.ts`, `chatStore.ts`, `uiStore.ts`
- `lib/`: `sseParser.ts`, `conversationList.ts`, `libraryItems.ts`
- `services/`: `apiClient.ts`, `authService.ts`, `chatService.ts`, `conversationService.ts`, `mcpService.ts`
- `hooks/`: `useAuth.ts`, `useUsernameCheck.ts`, `useChat.ts`, `useMcpServers.ts`
- `components/icons/`: `BrandIcons.tsx`, `StatusIcons.tsx`, `ChatIcons.tsx`, `NavIcons.tsx`, `PluginBrandIcons.tsx`, `LibraryIcons.tsx`
- `components/theme/`: `ThemeProvider.tsx`, `ThemeToggle.tsx` (+ `.module.scss`)
- `components/auth/`: `GoogleSignInButton.tsx`, `UsernameSetupModal.tsx`, `AuthCard.tsx`, `LoginScreen.tsx` (+ `.module.scss`)
- `components/chat/`: `ModelSwitcher.tsx`, `ToolCallCard.tsx`, `ChatMessageList.tsx`, `ChatComposer.tsx` (+ `.module.scss`)
- `components/mcp/`: `mcpFormUtils.ts`, `McpAuthFields.tsx`, `McpServerModal.tsx`, `McpServerDetails.tsx`, `McpServersDrawer.tsx` (+ `.module.scss`)
- `components/library/`: `LibraryView.tsx` (+ `.module.scss`), `LibraryWorkspace.tsx`
- `components/plugins/`: `pluginCatalogData.ts`, `PluginCatalogGrid.tsx`, `PluginsCatalogView.tsx` (+ `.module.scss`), `PluginsWorkspace.tsx`
- `components/workspace/`: `CollapsedSidebarRail.tsx`, `WorkspaceSidebar.tsx`, `SidebarChats.tsx`, `WorkspaceHeader.tsx`, `WorkspaceDrawers.tsx`, `WorkspaceShell.tsx`, `HomeScreen.tsx` (+ `.module.scss`)
- `tests/`: `auth/authStore.test.ts`, `auth/apiClient.test.ts`, `chat/chatStore.test.ts`, `mcp/mcpService.test.ts`, `ui/uiThemeAndChats.test.ts`

## Pending
- Add end-to-end Playwright UI tests against live AppSail backends
