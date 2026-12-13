# Architectural Decisions — `frontend`

- **FE-ADR-001 (Sass `.module.scss` + Custom SVGs):** Replaced default CSS/Tailwind options with `sass` CSS Modules (`*.module.scss`) and bespoke SVG components in `components/icons/` for full visual control over the Gemini/Claude/ChatGPT aesthetic.
- **FE-ADR-002 (Zustand + Native `fetch`/SSE):** Avoids heavy query/UI framework overhead; `fetch` with `ReadableStream` cleanly handles `POST`-based SSE streaming with `Authorization` headers (which `EventSource` cannot send).
- **FE-ADR-003 (Markdown & Shiki):** Use `react-markdown`, `remark-gfm`, and `shiki` for clean, safe, theme-matched code syntax highlighting.
- **FE-ADR-004 (Vercel Manual Deployment):** Connected manually in Vercel with Root Directory set to `frontend` and `NEXT_PUBLIC_API_URL` pointing to Zoho Catalyst's `fastify-backend` URL.
- **FE-ADR-005 (40–80 Line Rule):** Keep `.ts`, `.tsx`, and `.js` files strictly 40–80 lines by pairing small components with dedicated `.module.scss` and hook/service files.
