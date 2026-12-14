# Task Tracker — `fastapi-microservice`

## Completed
- [x] Configured FastAPI + Krutrim pluggable adapter (`app/llm/`), Python MCP tools (`app/mcp/`), and Astra/Cassandra chat logger (`app/logs/`)
- [x] Deployed `project-mcp-fastapi` to Zoho Catalyst AppSail Development
- [x] Updated `app/schemas/mcp.py`, `app/mcp/external_runner.py`, and `app/services/chat_service.py` to enforce untrusted external MCP description/output framing, propagate structured auth/execution errors, and emit `serverName` in `tool_call` SSE events
- [x] Verified all tests (`python -m pytest`: 7/7 passing) and 40–80 line compliance

## Pending
- [ ] Populate `KRUTRIM_API_KEY` and Astra DB / Cassandra credentials in `.env` and AppSail config if rotating keys
