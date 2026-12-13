# Start Session Workflow — `fastify-backend`

1. Read `fastify-backend/AGENTS.md` and root `AGENTS.md`.
2. Read `.agents/rules/coding-standards.md` (remember: **40–80 lines** per `.ts` file, Pure TypeScript).
3. Read `.agents/memory/CURRENT_STATE.md`, `TASK_TRACKER.md`, and `KNOWN_ISSUES.md`.
4. Inspect relevant files in `config/`, `plugins/`, and `modules/` before making edits.
5. Confirm required env vars (`DATABASE_URL`, `REDIS_URL`, `FASTAPI_URL`, `GO_LOG_URL`) against `config/env.ts` / `.env.example`.
6. Execute the task, run `npx tsc --noEmit` and `npm test`, check file line counts, and update `.agents/memory/`.
