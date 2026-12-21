# Task Tracker — `frontend`

## Completed
- [x] Scaffolded Next.js 16.5.1 + React 19.3.1 + TypeScript base
- [x] Built `/login` (`AuthCard`, `GoogleSignInButton`) and `/` (`WorkspaceShell`, `UsernameSetupModal`)
- [x] Added Next.js same-origin rewrites (`/api/v1/:path*` and `/api/mcp/:path*`) and COOP header
- [x] Built Krutrim streaming chat UI (`ChatMessageList`, `ChatComposer`, `ModelSwitcher`, `ToolCallCard`)
- [x] Built Universal MCP Connections Dashboard (`McpServersDrawer`, `McpServerDetails`, `McpServerModal`, `McpAuthFields`, `mcpFormUtils`)
- [x] Refined homepage/chatpage to ChatGPT-style layout + Light/Dark mode across Homepage, Library, Plugins, and Login screen
- [x] Built dedicated `/plugins` and `/library` pages + collapsed icon-only sidebar rail (`CollapsedSidebarRail`)
- [x] Connected separate Cassandra conversation history (`services/conversationService.ts`, `useChat`, `chatStore`, `SidebarChats`, `lib/conversationList.ts`) with date & time grouping (`Pinned`, `Recent · Today`, `Yesterday`, `Previous 7 Days`, `Previous Chats`) plus persisted pin/delete actions
- [x] Verified `tsc --noEmit`, `eslint`, `vitest`, and `next build`
- [x] Replaced default Next.js `app/favicon.ico` with branded Project-MCP `SparkleIcon` multi-size `app/favicon.ico`, `app/icon.svg`, and `app/apple-icon.png`
- [x] Reverted and deleted MCP server management & `/plugins` UI (`components/mcp/`, `components/plugins/`, `app/plugins/`, `PluginBrandIcons.tsx`, `WorkspaceDrawers.tsx`, `hooks/useMcpServers.ts`, `services/mcpService.ts`, `types/mcp.types.ts`, `tests/mcp/`) and removed MCP/Plugins buttons from workspace navigation and composer

## Pending
- [ ] Add end-to-end Playwright browser tests against deployed Vercel + AppSail URLs
