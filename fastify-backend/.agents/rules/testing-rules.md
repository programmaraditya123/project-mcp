# Testing Rules — `fastify-backend`

## Framework & Commands
- Runner: **Vitest** (`npm test`, `npm run test:watch`).
- Typecheck: `npx tsc --noEmit`.

## Coverage & Structure
- Place tests under `tests/` mirroring `modules/` and `plugins/` (e.g., `tests/auth/auth.bloom.test.ts`, `tests/auth/auth.service.test.ts`).
- Keep every `.test.ts` file between **40 and 80 lines**; split large suites by endpoint or behavior.
- Unit tests must mock `@neondatabase/serverless`, `ioredis`, `go-microservice`, and `fastapi-microservice` HTTP clients.
- Use Fastify's `app.inject()` for route, schema validation, and auth-guard integration tests without binding a real TCP port.

## Required Auth Test Cases
- `auth.bloom.test.ts`: Bloom hit (`1`) triggers Neon lookup; Bloom miss (`0`) skips Neon; `BF.ADD` runs after registration; startup warmup seeds existing usernames.
- `auth.service.test.ts`: Duplicate username/email conflict (`409`), Argon2 hash/verify, JWT issuance, refresh rotation, and audit log emission to `go-microservice`.
