# Testing Rules — `fastapi-microservice`

## Framework & Commands
- Runner: **pytest** (`pytest`, `pytest -v`) with `pytest-asyncio` and `httpx` `AsyncClient` / `ASGITransport`.

## Test Structure & Coverage
- Place tests under `tests/` mirroring `app/` (`tests/test_chat_api.py`, `tests/test_krutrim_adapter.py`, `tests/test_llm_registry.py`).
- Keep every `test_*.py` file strictly **40–80 lines**.
- Mock outbound `httpx` calls to Krutrim (using `respx` or `httpx.MockTransport`) in unit tests — never hit live paid LLM APIs in automated test runs.
- Test provider swapping in `test_llm_registry.py`, normalized tool-call parsing, SSE stream framing, and `x-internal-secret` rejection (`401`/`403`).
