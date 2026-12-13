# Changelog — `fastapi-microservice`

## [0.2.0] - 2026-12-13
### Added
- Implemented `app/core/config.py`, `app/api/health.py` (`/`, `/health`, `/api/v1/live` returning `"your fastapi backend is live"`), `main.py`, `server.py`, `requirements.txt`, `.env.example`, and `tests/test_live.py` (all `.py` files 40–80 lines, 5/5 `pytest` passing).
- Added AppSail `app-config.json` (`python_3_10`), `.catalystignore`, Linux `packages/`, and deployed `project-mcp-fastapi` to Zoho Catalyst AppSail Development (`https://project-mcp-fastapi-50048929163.development.catalystappsail.in`).

## [0.1.0] - 2026-12-13
### Added
- Created `AGENTS.md` and populated `.agents/` docs, rules, skills, memory, and session workflow.
- Specified `pip`, FastAPI + Pydantic v2 + `httpx`, pluggable Krutrim LLM adapter architecture, Zoho Catalyst deployment, and 40–80 line `.py` rule.
