---
name: feature-development
description: >-
  Use this skill when implementing or modifying a feature module in
  fastify-backend (auth, chat, mcp, or logs).
---

# Feature Development — `fastify-backend`

1. **Plan Module Files (40–80 lines each):**
   - Under `modules/<feature>/`, create `<f>.types.ts`, `<f>.schema.ts`, `<f>.repository.ts`, `<f>.service.ts`, `<f>.controller.ts`, and `<f>.routes.ts`.
2. **Enforce Boundaries:**
   - Validate request inputs with Zod in `*.schema.ts`.
   - Keep SQL queries inside `*.repository.ts` using `@neondatabase/serverless`.
   - Use `auth.bloom.ts` (`ioredis` `BF.EXISTS`/`BF.ADD`) for username checks and emit audit logs via `modules/logs/log.service.ts` to `go-microservice`.
3. **Register & Verify:**
   - Register the new routes plugin in `app.ts` under `/api/v1`.
   - Write Vitest unit/inject tests in `tests/<feature>/` (40–80 lines each).
   - Run `npx tsc --noEmit` and `npm test`, verify line counts (40–80 lines per `.ts` file), and update `.agents/memory/`.
