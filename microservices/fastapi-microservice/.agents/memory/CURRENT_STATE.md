# Current State — `fastapi-microservice`

**Last Updated:** 2026-12-21
**Phase:** Separate Astra DB / Cassandra Conversation History (`conversations`, `conversation_messages`) + Audit Logs (`user_chat_logs`) + Krutrim SSE streaming & built-in Python tools. External MCP server callback execution removed.

## Existing Files on Disk (all `.py` 40–80 lines)
- `main.py`, `server.py`, `requirements.txt`, `pytest.ini`, `.env.example`, `app-config.json`, `.catalystignore`, `migrations/001_chat_tool_logs.cql`, `migrations/002_conversations.cql`
- `app/core/`: `config.py`, `security.py`
- `app/schemas/`: `chat.py`, `logs.py`, `conversations.py`
- `app/llm/`: `base.py`, `catalog.py`, `krutrim_adapter.py`, `normalizer.py`, `registry.py`
- `app/mcp/`: `builtin_tools.py`, `registry.py`
- `app/logs/`: `astra_client.py`, `cassandra_logger.py`, `astra_conversations.py`, `conversation_store.py`
- `app/services/chat_service.py`, `app/api/`: `health.py`, `chat.py`, `conversations.py`
- `tests/`: `test_live.py`, `test_ai_layer.py`, `test_conversations.py`

## Catalyst AppSail (Development)
- Project: `project-mcp` (`81904000000114002`)
- Service: `project-mcp-fastapi` (`81904000000117001`) -> `https://project-mcp-fastapi-50048929163.development.catalystappsail.in`
