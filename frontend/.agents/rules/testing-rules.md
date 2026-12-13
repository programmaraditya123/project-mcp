# Testing Rules — `frontend`

## Framework & Commands
- Runner: **Vitest** (`npm test`) + React Testing Library for components/hooks/stores.
- Lint & Typecheck: `npm run lint` and `npx tsc --noEmit`.
- Production build check: `npm run build` (must succeed cleanly for Vercel).

## Test Standards
- Place tests under `tests/` mirroring `components/`, `hooks/`, `services/`, and `stores/`.
- Keep every `.test.ts` / `.test.tsx` file strictly **40–80 lines**.
- Mock `fetch` / `EventSource` responses when testing SSE chat streaming, debounced `/auth/check-username` calls, and Zustand store transitions.
- Verify responsive layouts, keyboard shortcuts (`Enter` to send, `Shift+Enter` for newline), and error states before finishing UI tasks.
