# Changelog — `frontend`

## [0.2.0] - 2026-12-13
### Added
- Built Google-only OAuth UI (`AuthCard`, `GoogleSignInButton`, `UsernameSetupModal`, `WorkspaceShell`) using `.module.scss` and custom SVG icons (`BrandIcons`, `StatusIcons`).
- Integrated `fastify-backend` auth APIs via Zustand (`authStore`), `apiClient` (auto refresh on `401`), `authService`, `useAuth`, and debounced `useUsernameCheck`.

## [0.1.0] - 2026-12-13
### Added
- Updated `frontend/AGENTS.md` and populated `.agents/` configuration.
