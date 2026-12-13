# Coding Standards — `fastify-backend`

## Strict 40–80 Line Rule
- **Every `.ts` and `.js` file MUST be 40–80 lines (inclusive).**
- Keep each file single-purpose:
  - Routes (`*.routes.ts`) register endpoints & attach schemas/preHandlers.
  - Controllers (`*.controller.ts`) parse validated requests and map service results to HTTP responses.
  - Services (`*.service.ts`) contain business logic (e.g., Bloom check → Neon check → hash → insert → log event).
  - Repositories (`*.repository.ts`) execute parameterized SQL against `@neondatabase/serverless`.
  - Bloom helpers (`auth.bloom.ts`) wrap `BF.EXISTS` / `BF.ADD` and startup warmup.
- If a file exceeds 80 lines, split into smaller domain helpers or sub-services. If under 40 lines, merge tightly related helpers without padding.

## TypeScript & Fastify Conventions
- Pure TypeScript (`strict: true`, no `any`). Migrate `auth.controller.js`, `auth.routes.js`, `auth.schema.js` to `.ts`.
- Validate all inputs with Zod schemas (`*.schema.ts`) and typed Fastify route generics (`*.types.ts`).
- Use `async/await` with `try/catch` or Fastify centralized `setErrorHandler`; propagate `x-request-id` across outbound `fetch` calls.
- Never block the Node.js event loop (use async `argon2`, streaming SSE, timeouts on `fetch`).
