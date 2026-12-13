# Security Rules — `frontend`

## Token & Cookie Handling
- Never store JWT access tokens or refresh secrets in `localStorage` or `sessionStorage`.
- Keep the short-lived access token in Zustand memory (`authStore.ts`) and rely on `credentials: "include"` so `fastify-backend` manages the HTTP-only refresh cookie.

## Secrets & XSS Protection
- Only expose `NEXT_PUBLIC_API_URL` to browser bundles; never add LLM keys, DB URLs, or MCP tokens as `NEXT_PUBLIC_*` variables.
- Render AI/tool Markdown safely using `react-markdown` + `remark-gfm` without `dangerouslySetInnerHTML` on untrusted strings (only use `shiki` sanitized output or safe React renderers).
- Validate client forms (signup, login, MCP config forms) before dispatch and sanitize display text.
