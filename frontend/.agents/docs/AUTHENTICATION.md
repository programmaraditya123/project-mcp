# Frontend Authentication Spec

## Google-Only Sign-In Flow
- Authentication uses **Google Identity Services** (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`) exclusively — no email/password forms.
- `GoogleSignInButton` loads Google's `gsi/client` script and sends the Google ID token (`credential`) to `POST /api/v1/auth/google`.
- If the backend returns `needsUsername: true` (first-time Google user), `UsernameSetupModal` prompts for a unique `@username` checked live via `GET /api/v1/auth/check-username` (RedisBloom + Neon) and saved via `POST /api/v1/auth/username`.

## Session Strategy
- **Access token:** Stored strictly in Zustand memory (`stores/authStore.ts`), attached by `services/apiClient.ts` as `Authorization: Bearer <token>`.
- **Refresh token:** Managed via HTTP-only cookie set by `fastify-backend` (`credentials: "include"`).
- **Silent refresh:** On page load or `401 Unauthorized`, `apiClient.ts` calls `POST /auth/refresh` once (with in-flight deduplication) and retries, or routes to `/login`.
