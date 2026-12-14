# Task Tracker — `fastapi-microservice`

## Completed
- [x] Configured FastAPI + Krutrim pluggable adapter (`app/llm/`), Python MCP tools (`app/mcp/`), and Astra/Cassandra chat logger (`app/logs/`)
- [x] Deployed `project-mcp-fastapi` to Zoho Catalyst AppSail Development
- [x] Updated `app/schemas/mcp.py`, `app/mcp/external_runner.py`, and `app/services/chat_service.py` for untrusted external MCP framing and `serverName` SSE metadata
- [x] Built separate Astra DB / Cassandra conversation history persistence (`migrations/002_conversations.cql`, `app/schemas/conversations.py`, `app/logs/astra_conversations.py`, `app/logs/conversation_store.py`, `app/api/conversations.py`) distinct from `user_chat_logs`
- [x] Verified all tests (`python -m pytest`: 8/8 passing) and 40–80 line compliance

## Pending
- [ ] Populate `KRUTRIM_API_KEY` and Astra DB / Cassandra credentials in `.env` and AppSail config if rotating keys
