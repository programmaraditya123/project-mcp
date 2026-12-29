# Monorepo Task Tracker

## Completed
- [x] Defined 4-service responsibility split and synchronous HTTP/SSE communication model
- [x] Created root `AGENTS.md` and `.agents/` configuration across root and all 4 services (no Docker)
- [x] Built `fastify-backend` Google-only auth + RedisBloom + Neon PostgreSQL + Cassandra log forwarding
- [x] Built `frontend` auth API integration and Gemini/Claude/ChatGPT-style auth & workspace UI
- [x] Cleaned `frontend/` to a single unstyled welcome page and removed `frontend/.agents/`
- [x] Cleaned `fastify-backend/` to health endpoints only and removed `fastify-backend/.agents/`
- [x] Cleaned `microservices/fastapi-microservice/` to health endpoints only and removed `.agents/`
- [x] Removed `microservices/go-microservice/`
- [x] Verified builds, typechecks, and unit tests across remaining services
- [x] Converted `microservices/go-microservice/` into a production-grade `chi/v5` + `.env` HTTP server with graceful shutdown, structured logging, security headers, credential validation, and unit tests
- [x] Implemented `fastify-backend/plugins/` (`neondb.ts`, `redis.ts`, `bloom.ts`, `jwt.ts`) and Neon schema (`db/schema.sql`) with voice auth tables
- [x] Implemented `fastify-backend/modules/auth/` with reusable JWT issuing, Google OAuth, Telegram Gateway phone login (`IN`, `US`, `CA`), Bloom + Neon username checks, rotating refresh cookies, and voice placeholder endpoints
- [x] Integrated auth API and `/auth` UI in `frontend/` with automatic 5-minute JWT refresh while logged in
- [x] Verified backend (`typecheck`, `vitest` 11/11, `tsc` build) and frontend (`typecheck`, `vitest` 5/5) plus 40–80 line counts
- [x] Styled `frontend/` with Sass `.module.scss` design tokens, `Inter` typography, custom SVG icons, polished landing page, split-layout `/auth` portal, live 5-minute refresh countdown dashboard, and production-grade copy (`typecheck`, `vitest`, `next build` passing)
- [x] Rebranded to **TokenlessAI** (`tokenlessai.vidorahub.in`), converted `/` into a responsive Claude/ChatGPT/Gemini-style chat workspace (`ChatWorkspace`, mobile drawer `ChatSidebar`, `ChatMessageList`, `ChatComposer`), themed `/auth` in emerald green, and updated `fastify-backend/.env.example` `FRONTEND_ORIGIN2`

- [x] Enabled automatic idempotent `db/schema.sql` initialization in `fastify-backend` on dev/prod startup (resolving `schema.sql` in both `tsx` and `dist/` builds) and verified with `vitest` (12/12)
- [x] Replaced chat top-right badge with circular profile icon, added bottom-left status-dot + hamburger popover menu (`Profile`, `Settings`, `Add tools`, `Sign in`/`Sign out`), and built extensible `/profile` and `/settings` pages (`typecheck`, `vitest` 7/7, `next build` passing)
- [x] Built modular `fastapi-microservice` (`gateway`, `chat` with Astra DB/Cassandra batch writes, `voice_auth` with Groq Whisper/Deepgram/ElevenLabs), bridged through `fastify-backend`, and integrated live chat + Voice tab into `frontend/` (`pytest` 13/13, Fastify `vitest` 13/13, frontend `vitest` 7/7)
- [x] Removed voice auth from `frontend/`, `fastify-backend/`, and `microservices/fastapi-microservice/` (including schema/types, routes, UI tab, config/env examples, AppSail script, and tests)

## Up Next
- [ ] Add real `TELEGRAM_GATEWAY_TOKEN` to `fastify-backend/.env` and Catalyst Console, plus redeploy `fastify-backend` and `fastapi-microservice`
- [ ] Drop legacy `voice_auth_profiles` table and `voice_*` columns on any existing Neon PostgreSQL database if previously initialized
