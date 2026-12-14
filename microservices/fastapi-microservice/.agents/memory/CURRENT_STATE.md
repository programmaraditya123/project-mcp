# Current State — `fastapi-microservice`

**Last Updated:** 2026-12-14
**Phase:** Krutrim AI orchestration (`gpt-oss-120b` default + runtime model switcher), Universal external MCP tool execution + untrusted data framing, and direct Astra/Cassandra per-user logging verified.

## Existing Files on Disk (all `.py` 40–80 lines)
- `main.py`, `server.py`, `requirements.txt`, `pytest.ini`, `.env.example`, `app-config.json`, `.catalystignore`, `migrations/001_chat_tool_logs.cql`
- `app/core/`: `config.py`, `security.py`
- `app/schemas/`: `chat.py`, `logs.py`, `mcp.py` (untrusted description framing)
- `app/llm/`: `base.py`, `catalog.py`, `krutrim_adapter.py`, `normalizer.py`, `registry.py`
- `app/mcp/`: `builtin_tools.py`, `external_runner.py` (rich MCP/error handling), `registry.py`
- `app/logs/`: `astra_client.py`, `cassandra_logger.py`
- `app/services/chat_service.py` (untrusted MCP framing + `serverName` SSE metadata), `app/api/`: `health.py`, `chat.py`
- `tests/`: `test_live.py`, `test_ai_layer.py`, `test_external_mcp.py` (7/7 `pytest` passing)

## Catalyst AppSail (Development)
- Project: `project-mcp` (`81904000000114002`)
- Service: `project-mcp-fastapi` (`81904000000117001`) -> `https://project-mcp-fastapi-50048929163.development.catalystappsail.in`
