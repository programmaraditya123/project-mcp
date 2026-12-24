# Monorepo Changelog

## [0.3.0] - 2026-12-24
### Changed
- Reset `frontend/` to a single unstyled welcome page (`app/layout.tsx`, `app/page.tsx`) with no CSS/SCSS/assets while preserving Vercel deployment config and `/api/v1/:path*` rewrite proxy.
- Reset `fastify-backend/` to minimal health API (`app.ts`, `server.ts`) exposing `/`, `/health`, and `/api/v1/health` with Zoho Catalyst AppSail config intact.
- Reset `microservices/fastapi-microservice/` to minimal health API (`main.py`, `server.py`) exposing `/`, `/health`, `/api/v1/health`, and `/api/v1/live` with Zoho Catalyst AppSail config intact.
- Trimmed unused dependencies from `frontend/package.json`, `fastify-backend/package.json`, and `microservices/fastapi-microservice/requirements.txt`.

### Removed
- Deleted `frontend/.agents/`, `fastify-backend/.agents/`, `microservices/fastapi-microservice/.agents/`, and their per-service `AGENTS.md` files.
- Deleted `microservices/go-microservice/`.
- Deleted all auth, chat, database, RedisBloom, Cassandra, LLM, MCP, UI component, and stylesheet files from all three services.

## [0.2.0] - 2026-12-13
### Added
- Implemented Google-only OAuth authentication across `fastify-backend` and `frontend` with RedisBloom duplicate-username checks, Neon PostgreSQL storage, `.module.scss` styling, and custom SVG icons.
- Added root `.gitignore` excluding `.env*`, `node_modules/`, `.next/`, `dist/`, and `.venv/`.

## [0.1.0] - 2026-12-13
### Added
- Root `AGENTS.md` and `.agents/` across root and all 4 services.
