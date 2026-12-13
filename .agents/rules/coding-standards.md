# Monorepo Coding Standards

## Strict File Size Rule (40–80 Lines)
- **Every `.js`, `.ts`, `.py`, and `.go` source code file MUST be between 40 and 80 lines (inclusive).**
- Do **not** exceed 80 lines. Split large handlers, services, or components into focused helpers, schemas, types, or sub-components.
- Do **not** leave tiny 5–30 line files when cohesive logic belongs together; keep each file substantial (40–80 lines) and single-purpose without artificial blank-line padding.
- Applies to all services (`fastify-backend`, `frontend`, `fastapi-microservice`, `go-microservice`).

## General Code Quality
- **Type safety everywhere:** Pure TypeScript in `fastify-backend` (migrate legacy `.js` stubs in `modules/auth/` to `.ts`) and `frontend`; Pydantic v2 + type hints in Python; idiomatic typed Go.
- **Layer separation:** Keep routes/handlers thin; put business logic in services and database/network I/O in repositories/clients.
- **Input validation at boundaries:** Validate all HTTP payloads, query params, and MCP tool arguments before execution.
- **No duplicate logic:** Extract shared utilities within each service rather than copy-pasting across modules.
- **Centralized error handling:** Return consistent structured JSON errors with correlation IDs; never leak stack traces or credentials.
