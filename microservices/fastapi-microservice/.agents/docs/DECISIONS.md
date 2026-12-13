# Architectural Decisions — `fastapi-microservice`

- **FA-ADR-001 (`pip` + `requirements.txt`):** Use standard `pip` and pinned `requirements.txt` for simple local `.venv` and Zoho Catalyst Python runtime builds.
- **FA-ADR-002 (Pluggable Krutrim Adapter):** Implement `BaseLLMAdapter` (`app/llm/base.py`) with `KrutrimAdapter` as default (`app/llm/krutrim_adapter.py`) and `app/llm/registry.py` factory so switching models or providers requires zero changes in `app/api/` or `app/services/`.
- **FA-ADR-003 (Synchronous HTTP/SSE):** Stream completions directly over FastAPI `StreamingResponse` back to `fastify-backend`, avoiding broker overhead.
- **FA-ADR-004 (Stateless Design):** No direct DB connections; `fastify-backend` passes conversation history and persists final messages/tool outputs.
- **FA-ADR-005 (Zoho Catalyst Deployment):** Package for Zoho Catalyst AppSail Python 3.12+ using `uvicorn main:app --host 0.0.0.0 --port $PORT`.
