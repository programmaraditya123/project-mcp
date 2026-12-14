# Changelog — `frontend`

## [0.5.0] - 2026-12-14
### Added
- Upgraded MCP UI (`McpServersDrawer`, `McpServerDetails`, `McpServerModal`, `McpAuthFields`, `mcpFormUtils`, `useMcpServers`, `mcpService`) into a ChatGPT Settings -> Apps style dashboard supporting auto-detection (`POST /mcp/auth/discover`), OAuth 2.1 Connect/Reconnect redirects, API Key, Bearer JWT, Backend-Signed JWT, Basic Auth, Custom Headers, Public connections, per-tool enable/disable toggles, JSON input schema inspection, and test execution.
- Added `serverName` attribution to `ToolCallCard` and enabled MCP tool count badge to `ChatComposer`, plus `/api/mcp/:path*` proxy rewrite in `next.config.ts`.

## [0.4.0] - 2026-12-14
### Added
- Built authenticated remote MCP server management UI (`McpServersDrawer`, `McpServerModal`, `WorkspaceSidebar`, `useMcpServers`, `mcpService`, `mcp.types.ts`) supporting Streamable HTTP / SSE transports, Bearer / API-key auth, tool discovery, and a 1-click Sample Video Sharing MCP loader.
- Added `tests/mcp/mcpService.test.ts`.

## [0.3.0] - 2026-12-14
### Added
- Built interactive Gemini/Claude-style Krutrim AI chat workspace (`ChatMessageList`, `ChatComposer`, `ModelSwitcher`, `ToolCallCard`, `ActivityLogDrawer`) with `react-markdown` + `remark-gfm`, SSE streaming (`lib/sseParser.ts`, `services/chatService.ts`, `hooks/useChat.ts`, `stores/chatStore.ts`), runtime model switching, and per-user Cassandra audit log inspection.
- Added `tests/chat/chatStore.test.ts` covering Zustand chat state and chunked SSE decoding.

## [0.2.1] - 2026-12-13
### Fixed
- Added Next.js same-origin `/api/v1/:path*` rewrite in `next.config.ts` and browser relative `/api/v1` base URL in `services/apiClient.ts` so browser requests bypass Zoho Catalyst AppSail's `ZGS` gateway `OPTIONS` preflight CORS strip.
- Added `Cross-Origin-Opener-Policy: same-origin-allow-popups` response header in `next.config.ts` so Google Identity Services `window.postMessage` is permitted.
- Added `tests/auth/apiClient.test.ts` covering same-origin base URL, rewrite target, and COOP headers.

## [0.2.0] - 2026-12-13
### Added
- Built Google-only OAuth UI (`AuthCard`, `GoogleSignInButton`, `UsernameSetupModal`, `WorkspaceShell`) using `.module.scss` and custom SVG icons (`BrandIcons`, `StatusIcons`).
- Integrated `fastify-backend` auth APIs via Zustand (`authStore`), `apiClient` (auto refresh on `401`), `authService`, `useAuth`, and debounced `useUsernameCheck`.

## [0.1.0] - 2026-12-13
### Added
- Updated `frontend/AGENTS.md` and populated `.agents/` configuration.
