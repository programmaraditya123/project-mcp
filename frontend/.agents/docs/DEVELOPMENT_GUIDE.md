# Development Guide — `frontend`

## Setup
1. Node.js 20+ required. Ensure `fastify-backend` is running on `http://localhost:4000`.
2. Create `frontend/.env.local` (from `.env.example`) with:
   - `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`
3. Install dependencies (adding `sass`, `zustand`, `react-markdown`, `remark-gfm`, `shiki`, and `vitest` when implementing): `npm install`.

## Commands
- `npm run dev` — Start Next.js 16 dev server on `http://localhost:3000`.
- `npm run build` — Production build check (matches Vercel build).
- `npm run lint` — Run ESLint 10 (`eslint-config-next`).
- `npm test` — Run `vitest`.

## UI & Code Workflow
- Always read relevant docs in `node_modules/next/dist/docs/` before writing App Router code.
- Keep all `.ts`, `.tsx`, and `.js` files **40–80 lines**; put styles in `*.module.scss` and icons in `components/icons/`.
