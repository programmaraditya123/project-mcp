# Task Tracker — `frontend`

## Completed
- [x] Scaffolded Next.js 16.5.1 + React 19.3.1 + TypeScript base
- [x] Built `/login` (`AuthCard`, `GoogleSignInButton`) and `/` (`WorkspaceShell`, `UsernameSetupModal`)
- [x] Added Next.js same-origin rewrites (`/api/v1/:path*` and `/api/mcp/:path*`) and COOP header
- [x] Built Krutrim streaming chat UI (`ChatMessageList`, `ChatComposer`, `ModelSwitcher`, `ToolCallCard` with MCP server attribution, `ActivityLogDrawer`)
- [x] Built Universal MCP Connections Dashboard (`McpServersDrawer`), Server Details & tool toggle/test UI (`McpServerDetails`), and dynamic Add/Edit Modal (`McpServerModal`, `McpAuthFields`, `mcpFormUtils`, auto-discovery + OAuth 2.1 Connect Account redirect)
- [x] Verified `tsc --noEmit`, `eslint`, `vitest`, and `next build`

## Pending
- [ ] Add end-to-end Playwright browser tests against deployed Vercel + AppSail URLs
