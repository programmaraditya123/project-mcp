# Task Tracker — `frontend`

## Completed
- [x] Scaffolded Next.js 16.5.1 + React 19.3.1 + TypeScript base
- [x] Finalized `frontend` `.agents/` specs (`.module.scss`, custom SVGs, Zustand, Vercel)
- [x] Installed `sass`, `zustand`, and `vitest` devDependencies
- [x] Built `globals.scss`, custom SVG icons, `authStore`, `apiClient`, `authService`, `useAuth`, `useUsernameCheck`
- [x] Built `/login` (`AuthCard`, `GoogleSignInButton`) and `/` (`WorkspaceShell`, `UsernameSetupModal`)
- [x] Verified `tsc --noEmit`, `eslint`, `vitest`, and `next build`
- [x] Added Next.js same-origin `/api/v1/:path*` rewrite proxy (`next.config.ts`, `apiClient.ts`) and `Cross-Origin-Opener-Policy: same-origin-allow-popups` header for Google OAuth
- [x] Built Krutrim streaming chat UI (`ChatMessageList`, `ChatComposer`, `ModelSwitcher`, `ToolCallCard`, `ActivityLogDrawer`, `useChat`, `chatStore`, `chatService`, `sseParser`) with `react-markdown` + `remark-gfm`
- [x] Built MCP Server management & authentication UI (`McpServersDrawer`, `McpServerModal`, `useMcpServers`, `mcpService`, `WorkspaceSidebar`)

## Pending
- [ ] Add end-to-end Playwright browser tests against deployed Vercel + AppSail URLs
