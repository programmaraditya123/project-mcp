# Monorepo Changelog

## [0.7.0] - 2026-12-29
### Removed
- Removed voice authentication across `microservices/fastapi-microservice/`, `fastify-backend/`, and `frontend/`:
  - Deleted `microservices/fastapi-microservice/app/modules/voice_auth/` and `tests/test_voice_auth.py`; removed voice STT config (`VOICE_PROVIDER`, `DEEPGRAM_API_KEY`, `ELEVENLABS_API_KEY`, `VOICE_MATCH_THRESHOLD`) from `app/core/config.py`, `main.py`, `.env.example`, and `scripts/configure-appsail.cjs`.
  - Deleted `fastify-backend/modules/voice/` and replaced `tests/chat_voice.test.ts` with `tests/chat.test.ts`; removed `/api/v1/auth/voice/*` routes, `voiceAuthSchema`, `voice_auth_profiles` table and `voice_*` columns from `db/schema.sql`, and `"voice"` auth method/fields from `auth.types.ts` and `auth.user.repo.ts`.
  - Deleted `frontend/components/auth/VoiceAuthPanel.tsx`; removed the Voice tab and styles from `/auth`, voice fields from `/profile`, `accountConfig.ts`, `AuthStatusPanel.tsx`, `types/auth.ts`, `lib/chatApi.ts`, and test fixtures.

## [0.6.0] - 2026-12-27
### Added
- Rebuilt `microservices/fastapi-microservice/app/` with modular architecture:
  - `core/`: typed `config.py`, constant-time `security.py` (`x-internal-secret`), and high-throughput `cassandra_store.py` (Astra DB Data API batch writer + in-memory fallback).
  - `modules/gateway/`: zero-token deterministic intent router (`pdf.merge`, `pdf.split`, `pdf.compress`, `doc.summarize`) and extensible tool registry (`GET/POST /internal/v1/gateway/tools`, `POST /internal/v1/gateway/route`).
  - `modules/chat/`: pluggable `KrutrimLLMAdapter`, minimal 6-message context window, gateway shortcut, and concurrent Cassandra writes (`POST /internal/v1/chat/send`, `GET /internal/v1/chat/conversations`).
  - `modules/voice_auth/`: pluggable STT providers (`GroqWhisperProvider` recommended, `DeepgramNovaProvider`, `ElevenLabsScribeProvider`), anti-replay challenge generator, enrollment, and verification routes.
- Added `fastify-backend` proxy bridges (`modules/proxy/fastapi.client.ts`, `modules/chat/chat.routes.ts`, `modules/voice/voice.routes.ts`) keeping `frontend` strictly behind `fastify-backend`.
- Integrated live chat API + zero-token tool-routing badge and green **Voice** tab (`VoiceAuthPanel.tsx`) in `frontend/`.

## [0.5.2] - 2026-12-26
### Changed
- Converted the chat top-right green username badge into a circular profile icon linking to `/profile` (or `/auth` when signed out).
- Converted the sidebar bottom-left badge into a status-dot + hamburger menu button opening an upward popover with `Profile`, `Settings`, `Add tools`, and `Sign in`/`Sign out`.
- Added `/profile` (username, identity details, and extensible `FUTURE_PROFILE_FIELDS`) and `/settings` (extensible `PERMISSION_ITEMS` toggles persisted in `localStorage` plus `#tools` section) sharing `components/account/account.module.scss`.

## [0.5.1] - 2026-12-26
### Fixed
- Enabled `autoInitSchema: true` for non-test environments in `fastify-backend/app.ts` so `db/schema.sql` tables auto-create on startup.
- Updated `fastify-backend/plugins/neondb.ts` to resolve `db/schema.sql` from both `src`/`tsx` (`../db/schema.sql`) and compiled `dist/` (`../../db/schema.sql`) and log errors gracefully without crashing `/health`.

## [0.5.0] - 2026-12-26
### Changed
- Rebranded platform UI and metadata to **TokenlessAI** (`https://tokenlessai.vidorahub.in`) across `frontend/app/layout.tsx`, `frontend/components/chat/chatTypes.ts`, and `fastify-backend/.env.example`.
- Replaced `/` landing page with a fully responsive Claude/ChatGPT/Gemini-style chat workspace (`ChatWorkspace`, collapsible mobile `ChatSidebar`, `ChatMessageList` with starter prompts, floating `ChatComposer`).
- Redesigned `/auth` with a cohesive emerald-green theme (`app/auth/auth.module.scss`, `components/auth/authComponents.module.scss`), top bar with `Back to chat` link, and responsive split layout.
- Removed unused `SiteHeader`, `ServiceStatusSection`, and `home.module.scss`; updated `frontend/tests/home.test.tsx`.

## [0.4.1] - 2026-12-26
### Changed
- Styled `frontend/` with a production-grade `.module.scss` design system (`app/globals.scss`, `Inter` via `next/font/google`, custom inline SVG icons in `components/ui/Icons.tsx`, no Tailwind or external icon packs).
- Added sticky frosted-glass `SiteHeader`, redesigned `/` landing page (`app/page.tsx`, `ServiceStatusSection`), split-layout `/auth` portal with Google/Phone tabs and clear microcopy, and polished signed-in `AuthStatusPanel` with a live 5-minute auto-refresh countdown.
- Replaced `app/auth/auth.module.css` with `auth.module.scss` and `components/auth/authComponents.module.scss`; updated `tests/home.test.tsx`.

## [0.4.0] - 2026-12-26
### Added
- `fastify-backend/plugins/`: `neondb.ts` (`@neondatabase/serverless`), `redis.ts` (`ioredis`), `bloom.ts` (`BF.RESERVE`/`BF.EXISTS`/`BF.ADD`), and `jwt.ts` (`@fastify/jwt` access + `refresh` namespace, `@fastify/cookie` HTTP-only cookies, reusable `issueTokenPair`, and `authenticate` preHandler).
- `fastify-backend/db/schema.sql`: Neon PostgreSQL schema with `users`, `auth_identities`, future-ready `voice_auth_profiles`, and rotating `sessions`.
- `fastify-backend/modules/auth/`: Google ID token auth (`google-auth-library`), Telegram Gateway API phone OTP verification for `IN`, `US`, and `CA`, Bloom filter + Neon duplicate-username checking, reusable `issueSessionForUser` JWT flow, refresh token rotation, logout, `/me`, and `501` voice auth placeholder routes.
- `frontend/`: Auth types/API client, `AuthProvider` with automatic 5-minute JWT refresh interval once signed in, `/auth` portal (`GoogleSignInButton`, `PhoneAuthForm`, `UsernameChecker`, `AuthStatusPanel`), and unit tests.
- Updated `fastify-backend/.env.example` with Telegram Gateway, Bloom key, cookie security, and `FRONTEND_ORIGIN1`/`FRONTEND_ORIGIN2` entries.

## [0.3.1] - 2026-12-24
### Added
- Rebuilt `microservices/go-microservice/` as a production-grade Go 1.24 + `chi/v5` + `godotenv` server with `.env`/`.env.example` (port, timeouts, Cassandra, Astra DB, Redis, and internal secret config), Catalyst port precedence, structured JSON `slog` logging, `x-request-id` correlation, security headers, panic recovery, constant-time internal auth middleware, graceful shutdown, and unit tests (`go vet`, `go test ./...`, and `go build` passing; all `.go` files 40–80 lines).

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
