# Changelog — `fastapi-microservice`

## [0.5.0] - 2026-12-21
### Removed
- Reverted external MCP server execution: deleted `app/mcp/external_runner.py`, `app/schemas/mcp.py`, and `tests/test_external_mcp.py`, and stripped `external_tools` / `tool_callback_url` from `app/schemas/chat.py`, `app/services/chat_service.py`, and `main.py`. Kept built-in Python tools (`app/mcp/builtin_tools.py`, `app/mcp/registry.py`).

## [0.4.0] - 2026-12-14
### Added
- Built separate Astra DB / Cassandra conversation history storage (`migrations/002_conversations.cql`, `app/schemas/conversations.py`, `app/logs/astra_conversations.py`, `app/logs/conversation_store.py`, `app/api/conversations.py`), keeping `user_chat_logs` strictly for audit logs while persisting per-conversation metadata (`conversations`) and ordered messages (`conversation_messages`).
- Wired `ChatOrchestrator.stream_turn` (`app/services/chat_service.py`) and `main.py` to persist conversation turns and serve `/internal/v1/conversations/{user_id}` CRUD endpoints.
- Added `tests/test_conversations.py` (`python -m pytest`: 8/8 passing).

## [0.3.2] - 2026-12-14
### Added
- Updated `app/schemas/mcp.py`, `app/mcp/external_runner.py`, and `app/services/chat_service.py` to frame external MCP descriptions and tool results as untrusted external data, propagate structured MCP/auth errors, and emit `serverName` metadata in `tool_call` SSE events.
- Expanded `tests/test_external_mcp.py` (`python -m pytest`: 7/7 passing).

## [0.3.1] - 2026-12-14
### Added
- Added user-authenticated external MCP tool forwarding (`app/schemas/mcp.py`, `app/mcp/external_runner.py`, `app/services/chat_service.py`) calling back `fastify-backend` `/api/v1/mcp/internal/execute` and recording external MCP tool traces in Astra DB / Cassandra `user_chat_logs`.
- Added `tests/test_external_mcp.py` (7/7 `pytest` passing).

## [0.3.0] - 2026-12-14
### Added
- Built pluggable LLM adapter layer (`app/llm/`) with Krutrim Cloud streaming & tool-calling (`gpt-oss-120b` default, `gpt-oss-20b`, `gemma-4-31b-it`, `Qwen3.5-9B`, plus runtime model switching via `POST /internal/v1/models/select`).
- Added Python MCP tool registry (`calculate_math`, `get_utc_time`, `validate_json`, `analyze_text_stats`) with execution timing & self-documenting explanations.
- Added direct DataStax Astra DB / Cassandra per-user Q&A + tool-usage audit logger (`app/logs/`, `migrations/001_chat_tool_logs.cql`) with memory ring-buffer fallback and `GET /internal/v1/logs/{user_id}`.
- Added `pytest.ini` and `tests/test_ai_layer.py` (6/6 tests passing).

## [0.2.0] - 2026-12-13
### Added
- Implemented `app/core/config.py`, `app/api/health.py` (`/`, `/health`, `/api/v1/live` returning `"your fastapi backend is live"`), `main.py`, `server.py`, `requirements.txt`, `.env.example`, and `tests/test_live.py` (all `.py` files 40–80 lines, 5/5 `pytest` passing).
- Added AppSail `app-config.json` (`python_3_10`), `.catalystignore`, Linux `packages/`, and deployed `project-mcp-fastapi` to Zoho Catalyst AppSail Development (`https://project-mcp-fastapi-50048929163.development.catalystappsail.in`).

## [0.1.0] - 2026-12-13
### Added
- Created `AGENTS.md` and populated `.agents/` docs, rules, skills, memory, and session workflow.
- Specified `pip`, FastAPI + Pydantic v2 + `httpx`, pluggable Krutrim LLM adapter architecture, Zoho Catalyst deployment, and 40–80 line `.py` rule.
