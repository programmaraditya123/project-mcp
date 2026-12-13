# Requirements — `frontend`

## Functional Requirements
1. **Chat Interface (Gemini / Claude / ChatGPT style):**
   - Responsive sidebar (drawer on mobile, collapsible rail on desktop).
   - Floating/centered prompt composer with auto-growing textarea, model selector, and stop-streaming button.
   - Streaming Markdown + `shiki` code blocks with one-click copy and collapsible MCP tool-execution cards.
2. **Auth Flow:**
   - Signup form with debounced username availability badge (`GET /auth/check-username`).
   - Login, silent token refresh (`POST /auth/refresh` on `401`), and logout.
3. **MCP Server Management:**
   - View configured MCP servers, toggle enabled status, inspect discovered tools, and add/delete server configs.

## Non-Functional Requirements
- Every `.ts`, `.tsx`, and `.js` file strictly **40–80 lines**.
- Zero Tailwind or external icon library dependencies; pure `.module.scss` + custom SVGs.
- Accessible keyboard navigation and dark/light theme support.
