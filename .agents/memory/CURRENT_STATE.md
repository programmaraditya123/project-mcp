# Monorepo Current State

**Last Updated:** 2026-12-24
**Phase:** Repository cleaned to minimal deployable baseline (unstyled frontend welcome page + Fastify and FastAPI health APIs).

## Status by Service
- **`frontend/`**: Single unstyled Next.js 16 welcome page (`app/layout.tsx`, `app/page.tsx`) with `/api/v1/:path*` rewrite proxy to `fastify-backend`. Removed `.agents/`, `AGENTS.md`, styles, components, hooks, stores, services, types, public assets, and extra routes. Verified `next build`, `typecheck`, and `vitest`.
- **`fastify-backend/`**: Minimal pure TypeScript Fastify health API (`app.ts`, `server.ts`) exposing `/`, `/health`, and `/api/v1/health` with `x-request-id` correlation and Catalyst AppSail port resolution. Removed `.agents/`, `AGENTS.md`, `config/`, `modules/`, `plugins/`, and `migrations/`. Verified `typecheck`, `vitest` (5/5), and `tsc` build.
- **`microservices/fastapi-microservice/`**: Minimal FastAPI health service (`main.py`, `server.py`) exposing `/`, `/health`, `/api/v1/health`, and `/api/v1/live` with `x-request-id` correlation and Catalyst AppSail port resolution. Removed `.agents/`, `AGENTS.md`, `app/`, and `migrations/`. Verified `pytest` (7/7).
- **`microservices/go-microservice/`**: Removed completely.
