# Task Tracker — `fastapi-microservice`

## Completed
- [x] Finalized `fastapi-microservice` tech stack (`pip`, Krutrim pluggable adapter, Python `mcp`, Zoho Catalyst) and `.agents/` specs
- [x] Created `requirements.txt`, `.env.example`, `app/core/config.py`, `app/api/health.py`, `main.py`, and `server.py` (all `.py` 40–80 lines)
- [x] Added `tests/test_live.py` (`pytest` 5/5 passing) and Zoho Catalyst AppSail config (`app-config.json`, `.catalystignore`, Linux `packages/`)
- [x] Deployed `project-mcp-fastapi` to Zoho Catalyst AppSail Development (`https://project-mcp-fastapi-50048929163.development.catalystappsail.in`)
- [x] Implemented pluggable Krutrim LLM layer (`app/llm/{base,catalog,krutrim_adapter,normalizer,registry}.py`), Python MCP tools (`app/mcp/`), direct Astra DB / Cassandra per-user logger (`app/logs/`, `migrations/001_chat_tool_logs.cql`), streaming chat orchestrator (`app/services/chat_service.py`), and `tests/test_ai_layer.py` (6/6 `pytest` passing)

## Pending
- [ ] Populate `KRUTRIM_API_KEY` and Astra DB / Cassandra credentials in `.env` and AppSail config
