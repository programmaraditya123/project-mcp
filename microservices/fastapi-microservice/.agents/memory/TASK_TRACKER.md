# Task Tracker — `fastapi-microservice`

## Completed
- [x] Finalized `fastapi-microservice` tech stack (`pip`, Krutrim pluggable adapter, Python `mcp`, Zoho Catalyst) and `.agents/` specs

## Pending
- [ ] Create `requirements.txt`, `.env.example`, and `pytest.ini`
- [ ] Implement `app/core/` (`config.py`, `security.py`, `exceptions.py`) and `app/schemas/`
- [ ] Implement `app/llm/` (`base.py`, `krutrim_adapter.py`, `registry.py`, `normalizer.py`)
- [ ] Implement `app/services/chat_service.py` and `app/api/{health.py,chat.py,models.py}`
- [ ] Write `pytest` tests (`respx` / `httpx` mocks) and Zoho Catalyst AppSail startup config
