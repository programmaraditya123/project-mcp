# TECH_STACK.md — `fastapi-microservice`

## Locked Stack
| Component | Choice | Notes |
|---|---|---|
| **Language & Runtime** | Python 3.12+ | Strictly **40–80 lines** per `.py` file |
| **Package Manager** | `pip` + `requirements.txt` (+ `.venv`) | Pinned dependency versions |
| **Web Framework** | FastAPI + `uvicorn` | Port `8000` locally; Zoho Catalyst AppSail in prod |
| **Validation & Config** | Pydantic v2 + `pydantic-settings` | Request/response & SSE chunk schemas |
| **HTTP Client** | `httpx` (`AsyncClient`) | Connection pooling & streaming to Krutrim / LLM APIs |
| **Primary LLM** | **Krutrim** (via pluggable `BaseLLMAdapter`) | Swappable anytime via `LLM_PROVIDER` / `LLM_MODEL` |
| **MCP SDK** | Official Python `mcp` SDK | Optional internal Python MCP tools |
| **Testing** | `pytest`, `pytest-asyncio`, `respx` | Mock LLM HTTP calls in unit tests |
