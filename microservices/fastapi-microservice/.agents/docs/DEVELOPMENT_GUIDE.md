# Development Guide — `fastapi-microservice`

## Setup
1. Python 3.12+ required. Create virtual environment:
   - `python -m venv .venv`
   - Activate `.venv` (`.\.venv\Scripts\Activate.ps1` on Windows)
2. Install dependencies: `pip install -r requirements.txt`
3. Copy `.env.example` to `.env` and set `PORT=8000`, `LLM_PROVIDER=krutrim`, `KRUTRIM_API_KEY`, `KRUTRIM_BASE_URL`, `LLM_MODEL`, and `INTERNAL_SERVICE_SECRET`.

## Commands
- `uvicorn main:app --host 0.0.0.0 --port 8000 --reload` — Run dev server.
- `pytest` — Run unit and ASGI integration tests.

## Swapping LLM Models / Providers
- To change models on the fly, update `LLM_MODEL` in `.env` or pass `model` / `provider` in `/internal/v1/chat/stream`.
- To add a new provider, create `app/llm/<provider>_adapter.py` (40–80 lines) implementing `BaseLLMAdapter` and register it in `app/llm/registry.py`.
