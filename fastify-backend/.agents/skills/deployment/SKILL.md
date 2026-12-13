---
name: deployment
description: >-
  Use this skill when building, configuring, or deploying fastify-backend to
  Zoho Catalyst.
---

# Deploy `fastify-backend` to Zoho Catalyst

Follow these steps when preparing or deploying `fastify-backend`:

1. **Verify Build & Tests:**
   - Run `npx tsc --noEmit` and `npm test` (`vitest`).
   - Run `npm run build` and confirm `dist/server.js` exists and listens on `Number(process.env.X_ZOHO_CATALYST_LISTEN_PORT || process.env.PORT || 4000)` bound to `0.0.0.0`.
2. **Check Zoho Catalyst AppSail Config:**
   - Ensure startup command is `node dist/server.js` and Node.js 20+ runtime is selected.
   - Verify health check path `/api/v1/health` returns HTTP `200`.
3. **Environment Secrets (Catalyst Console / CLI):**
   - Confirm `DATABASE_URL` (Neon), `REDIS_URL` (Redis Stack / RedisBloom), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `FASTAPI_URL`, `GO_LOG_URL`, and `FRONTEND_ORIGIN` are configured without committing `.env`.
4. **Deploy & Smoke Test:**
   - Deploy via `catalyst deploy` and verify `/api/v1/health` and `/api/v1/auth/check-username`.
