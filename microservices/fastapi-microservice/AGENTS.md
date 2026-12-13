# AI Agent Instructions — `fastapi-microservice`

You are working on **`microservices/fastapi-microservice`**, the Python AI/LLM orchestration and Python MCP service for **Project-MCP** (port `8000`, deployed on **Zoho Catalyst**).

## Before Starting Any Task
1. Read `.agents/rules/architecture-rules.md`, `coding-standards.md`, `security-rules.md`, and `testing-rules.md`.
2. Read `.agents/docs/TECH_STACK.md` and `SYSTEM_ARCHITECTURE.md`.
3. Read `.agents/memory/CURRENT_STATE.md` and `TASK_TRACKER.md`.
4. Inspect `main.py` and `app/` modules before making changes.

## Non-Negotiable Constraints
- **File size limit:** Every `.py` file MUST be strictly between **40 and 80 lines**.
- **Package manager:** `pip` with `requirements.txt` (and local `.venv`).
- **Pluggable LLM Layer:** Use **Krutrim** as the default provider behind `app/llm/base.py` + `app/llm/registry.py` so any model or provider can be swapped via configuration without refactoring business logic.
- **Synchronous Internal Service:** Serves HTTP/SSE requests exclusively from `fastify-backend` (`:4000`). Do not access Neon PostgreSQL, Redis, or Cassandra directly.

## After Completing Any Task
1. Run `pytest` and verify all tests pass.
2. Verify all modified `.py` files are **40–80 lines**.
3. Update `.agents/memory/TASK_TRACKER.md`, `CURRENT_STATE.md`, and `CHANGELOG.md`.
