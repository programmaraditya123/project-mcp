# Current State — `fastapi-microservice`

**Last Updated:** 2026-12-14
**Phase:** Krutrim AI orchestration (`gpt-oss-120b` default + runtime model switcher), Python MCP tools, and direct Cassandra/Astra per-user chat logger implemented and tested.

## Existing Files on Disk (all 20 `.py` files 41–80 lines)
- `main.py`, `server.py`, `requirements.txt`, `pytest.ini`, `.env.example`, `app-config.json`, `.catalystignore`, `migrations/001_chat_tool_logs.cql`
- `app/core/`: `config.py`, `security.py`
- `app/schemas/`: `chat.py`, `logs.py`
- `app/llm/`: `base.py`, `catalog.py`, `krutrim_adapter.py`, `normalizer.py`, `registry.py`
- `app/mcp/`: `builtin_tools.py`, `registry.py`
- `app/logs/`: `astra_client.py`, `cassandra_logger.py`
- `app/services/chat_service.py`, `app/api/`: `health.py`, `chat.py`
- `tests/`: `test_live.py`, `test_ai_layer.py` (6/6 `pytest` passing)
- `packages/` (gitignored Linux `manylinux2014_x86_64` Python 3.10 runtime wheels for AppSail)

## Catalyst AppSail (Development)
- Project: `project-mcp` (`81904000000114002`)
- Service: `project-mcp-fastapi` (`81904000000117001`) -> `https://project-mcp-fastapi-50048929163.development.catalystappsail.in`

## Pending
- Supply `KRUTRIM_API_KEY` (and optional Astra DB / Cassandra credentials) and redeploy both AppSail services
