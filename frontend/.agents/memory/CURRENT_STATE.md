# Current State — `frontend`

**Last Updated:** 2026-12-13
**Phase:** Google-only Auth API integration with same-origin `/api/v1` proxy and COOP headers verified.

## Implemented Files (all 40–80 lines for `.ts`/`.tsx`)
- `.env.example`, `next.config.ts` (`/api/v1/:path*` rewrite + `Cross-Origin-Opener-Policy: same-origin-allow-popups`), `app/globals.scss`, `app/layout.tsx`, `app/login/page.tsx`, `app/page.tsx`
- `types/auth.types.ts`, `stores/authStore.ts`
- `services/`: `apiClient.ts`, `authService.ts`
- `hooks/`: `useAuth.ts`, `useUsernameCheck.ts`
- `components/icons/`: `BrandIcons.tsx`, `StatusIcons.tsx`
- `components/auth/`: `GoogleSignInButton.tsx`, `UsernameSetupModal.tsx`, `AuthCard.tsx`, `LoginScreen.tsx` (+ `.module.scss`)
- `components/workspace/`: `WorkspaceShell.tsx`, `HomeScreen.tsx` (+ `.module.scss`)
- `tests/auth/`: `authStore.test.ts`, `apiClient.test.ts`

## Pending
- Build streaming chat UI (`react-markdown`, `remark-gfm`, `shiki`) and MCP management views
