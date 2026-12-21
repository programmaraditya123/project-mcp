# Task Tracker — `fastapi-microservice`

## Completed
- [x] Configured FastAPI + Krutrim pluggable adapter (`app/llm/`), built-in Python tools (`app/mcp/`), and Astra/Cassandra chat logger (`app/logs/`)
- [x] Deployed `project-mcp-fastapi` to Zoho Catalyst AppSail Development
- [x] Built separate Astra DB / Cassandra conversation history persistence (`migrations/002_conversations.cql`, `app/schemas/conversations.py`, `app/logs/astra_conversations.py`, `app/logs/conversation_store.py`, `app/api/conversations.py`) distinct from `user_chat_logs`
- [x] Reverted and deleted external MCP server runner (`app/mcp/external_runner.py`, `app/schemas/mcp.py`, `tests/test_external_mcp.py`) and removed `external_tools` / `tool_callback_url` plumbing

## Pending
- [ ] Populate `KRUTRIM_API_KEY` and Astra DB / Cassandra credentials in `.env` and AppSail config if rotating keys
