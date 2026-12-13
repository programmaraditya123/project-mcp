---
name: deployment
description: >-
  Use this skill when packaging, configuring, or deploying
  fastapi-microservice to Zoho Catalyst.
---

# Deploy `fastapi-microservice` to Zoho Catalyst

1. **Pre-Deploy Verification:**
   - Ensure `requirements.txt` is pinned and up to date (`pip freeze` audited).
   - Run `pytest` and confirm all `.py` files are **40–80 lines**.
2. **Zoho Catalyst AppSail Setup:**
   - Select Python 3.12+ runtime and set start command to `uvicorn main:app --host 0.0.0.0 --port ${X_ZOHO_CATALYST_LISTEN_PORT:-8000}`.
   - Configure health check path `/health`.
3. **Environment Variables:**
   - Set `LLM_PROVIDER`, `LLM_MODEL`, `KRUTRIM_API_KEY`, `KRUTRIM_BASE_URL`, and `INTERNAL_SERVICE_SECRET` in Catalyst environment settings.
4. **Smoke Test:**
   - Verify `/health` returns `200` and `/internal/v1/models` rejects missing `x-internal-secret`.
