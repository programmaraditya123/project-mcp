# Current State — `frontend`

**Last Updated:** 2026-12-13
**Phase:** Google-only Auth API integration and Gemini/Claude/ChatGPT-style UI implemented and verified.

## Implemented Files (all 40–80 lines for `.ts`/`.tsx`)
- `.env.example`, `app/globals.scss`, `app/layout.tsx`, `app/login/page.tsx`, `app/page.tsx`
- `types/auth.types.ts`, `stores/authStore.ts`
- `services/`: `apiClient.ts`, `authService.ts`
- `hooks/`: `useAuth.ts`, `useUsernameCheck.ts`
- `components/icons/`: `BrandIcons.tsx`, `StatusIcons.tsx`
- `components/auth/`: `GoogleSignInButton.tsx`, `UsernameSetupModal.tsx`, `AuthCard.tsx`, `LoginScreen.tsx` (+ `.module.scss`)
- `components/workspace/`: `WorkspaceShell.tsx`, `HomeScreen.tsx` (+ `.module.scss`)
- `tests/auth/authStore.test.ts` (2/2 passing)

## Pending
- Populate `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `.env.local`
- Build streaming chat UI (`react-markdown`, `remark-gfm`, `shiki`) and MCP management views
