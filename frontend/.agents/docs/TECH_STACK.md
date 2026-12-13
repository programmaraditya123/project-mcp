# TECH_STACK.md — `frontend`

## Locked Stack
| Component | Choice | Notes |
|---|---|---|
| **Framework** | Next.js `16.5.1` (App Router) + React `19.3.1` | Check `node_modules/next/dist/docs/` before editing |
| **Language** | TypeScript `^5` | Strict mode; **40–80 lines** per `.ts`/`.tsx`/`.js` file |
| **Styling** | Sass (`sass`) + CSS Modules (`*.module.scss`) | No Tailwind CSS; theme variables in `globals.scss` |
| **Icons** | Custom SVG React components (`components/icons/`) | Lightweight, theme-aware (`currentColor`) |
| **State Management** | Zustand | `authStore`, `chatStore`, `uiStore` |
| **Networking / SSE** | Native `fetch` + `ReadableStream` SSE parser | Talks solely to `fastify-backend` (`:4000`) |
| **Markdown & Code** | `react-markdown`, `remark-gfm`, `shiki` | Gemini/Claude/ChatGPT-style code blocks with copy button |
| **Testing & Linting** | `vitest`, ESLint `10` (`eslint-config-next`) | Port `3000` locally; deployed on **Vercel** |
