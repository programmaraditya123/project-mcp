# Changelog — `frontend`

## [0.7.0] - 2026-12-14
### Added / Changed
- Connected separate Cassandra/Astra conversation history endpoints via `services/conversationService.ts` (`GET/PATCH/DELETE /chat/conversations`), decoupled completely from audit logs.
- Updated `stores/chatStore.ts` (unique per-chat `conversationId`, conversation list state) and `hooks/useChat.ts` (`selectConversation`, `togglePinConversation`, `deleteConversation`, `refreshConversations`).
- Updated `lib/conversationList.ts` and `SidebarChats.tsx` to group chats by date and time (`Pinned`, `Recent · Today`, `Yesterday`, `Previous 7 Days`, `Previous Chats`) with clock/date labels and persisted pin/delete buttons, and wired `lib/libraryItems.ts` + `LibraryWorkspace.tsx` to `conversations`.
- Expanded `tests/ui/uiThemeAndChats.test.ts` to cover date/time grouping and Library filtering.

## [0.6.2] - 2026-12-14
### Added / Removed
- Removed `Activity logs` sidebar item, header button, and `ActivityLogDrawer` UI components.
- Added dedicated `/library` route (`app/library/page.tsx`, `LibraryWorkspace.tsx`, `LibraryView.tsx`, `lib/libraryItems.ts`, `LibraryIcons.tsx`) matching the ChatGPT Library grid/list layout with `Suggested`, `Favorites`, `Folders`, `Images`, and `All` tabs.
- Added collapsed icon-only sidebar rail (`CollapsedSidebarRail.tsx`) when the sidebar is collapsed on desktop across `/`, `/library`, and `/plugins`.

## [0.6.1] - 2026-12-14
### Added / Changed
- Added dedicated `/plugins` route (`app/plugins/page.tsx`, `PluginsWorkspace.tsx`, `PluginsCatalogView.tsx`, `PluginCatalogGrid.tsx`, `pluginCatalogData.ts`, `PluginBrandIcons.tsx`) sharing the exact `WorkspaceSidebar` and rendering the ChatGPT-style 2-column `Plugins` / `Skills` directory.
- Updated `WorkspaceSidebar` (`activeRoute`) and `WorkspaceShell` so clicking `Plugins` navigates to `/plugins` instead of opening a modal, and extended `McpServerModal` + `WorkspaceDrawers` to prefill connector presets.

## [0.6.0] - 2026-12-14
### Added / Changed
- Built full Light & Dark mode (`stores/uiStore.ts`, `components/theme/ThemeProvider.tsx`, `ThemeToggle.tsx`, `[data-theme="light" | "dark"]` variables in `app/globals.scss`) covering Login and Workspace screens.
- Refined Homepage/Chatpage into a ChatGPT-inspired workspace (`WorkspaceSidebar`, `SidebarChats`, `WorkspaceHeader`, `ModelSwitcher` popover, centered `"Where should we begin?"` empty stage with floating pill `ChatComposer`).
