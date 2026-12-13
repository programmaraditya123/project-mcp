# Development Guide — `fastify-backend`

## Setup
1. Ensure Node.js 20+ is installed and Redis Stack with RedisBloom (`:6379` local native or Redis Cloud) is reachable.
2. Copy `.env.example` to `.env` and set:
   - `PORT=4000`
   - `DATABASE_URL` (Neon PostgreSQL URL)
   - `REDIS_URL=redis://localhost:6379`
   - `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`
   - `FASTAPI_URL=http://localhost:8000`
   - `GO_LOG_URL=http://localhost:8080`
3. Install dependencies: `npm install`

## Commands
- `npm run dev` — Run `server.ts` with `tsx watch` on port `4000`.
- `npm run build` — Compile TypeScript (`tsc`) to `dist/`.
- `npm start` — Run compiled `dist/server.js` (used by Zoho Catalyst AppSail).
- `npm test` — Run `vitest` test suite.
- `npx tsc --noEmit` — Typecheck without emitting files.

## Coding Workflow
- Keep every `.ts` file strictly **40–80 lines**.
- When adding a new feature module under `modules/<name>/`, create `<name>.routes.ts`, `<name>.controller.ts`, `<name>.service.ts`, `<name>.repository.ts`, `<name>.schema.ts`, and `<name>.types.ts`.
