---
name: monorepo-sync
description: >-
  Use this skill when making cross-service changes spanning frontend,
  fastify-backend, fastapi-microservice, or go-microservice contracts.
---

# Monorepo Cross-Service Sync

Follow these steps whenever an API payload, auth flow, MCP schema, or log format changes across services:

1. **Confirm Ownership:** Check `.agents/rules/architecture-rules.md` to ensure the right service owns the change (`fastify-backend` gateway/Neon/RedisBloom, `fastapi-microservice` LLM, `go-microservice` Cassandra logs, `frontend` UI).
2. **Update Contracts First:** Update the relevant service's `.agents/docs/API_DOCUMENTATION.md` before editing code.
3. **Sync Types & Schemas:**
   - Update `fastify-backend` TypeScript types/Zod schemas.
   - Mirror payload changes in `frontend/types/`, `fastapi-microservice/app/schemas/`, or `go-microservice/internal/model/`.
4. **Verify File Sizes:** Ensure every touched `.ts`, `.js`, `.py`, and `.go` file remains strictly **40–80 lines**.
5. **Run Service Tests:** Execute `vitest`, `pytest`, and `go test ./...` on all affected services and update each service's `.agents/memory/TASK_TRACKER.md` and `CHANGELOG.md`.
