---
name: deployment
description: >-
  Use this skill when preparing, verifying, or troubleshooting frontend builds
  for manual Vercel deployment.
---

# Deploy `frontend` to Vercel (Manual Connection)

1. **Pre-Flight Checks:**
   - Run `npx tsc --noEmit`, `npm run lint`, and `npm test`.
   - Run `npm run build` locally to catch Next.js 16 App Router or TypeScript build errors before pushing.
2. **Vercel Project Settings (Manual Setup):**
   - Framework Preset: **Next.js**.
   - Root Directory: `frontend`.
   - Build Command: `npm run build` / Output: `.next`.
3. **Environment Variables in Vercel:**
   - Set `NEXT_PUBLIC_API_URL` to the deployed Zoho Catalyst `fastify-backend` `/api/v1` URL.
   - Ensure zero backend secrets are added as `NEXT_PUBLIC_*`.
4. **Post-Deploy Verification:**
   - Verify CORS + HTTP-only refresh cookie flow between the Vercel domain and Zoho Catalyst `fastify-backend`.
