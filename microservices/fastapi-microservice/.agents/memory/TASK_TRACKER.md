# Task Tracker — `fastapi-microservice`

## Completed
- [x] Finalized `fastapi-microservice` tech stack (`pip`, Krutrim pluggable adapter, Python `mcp`, Zoho Catalyst) and `.agents/` specs
- [x] Created `requirements.txt`, `.env.example`, `app/core/config.py`, `app/api/health.py`, `main.py`, and `server.py` (all `.py` 40–80 lines)
- [x] Added `tests/test_live.py` (`pytest` 5/5 passing) and Zoho Catalyst AppSail config (`app-config.json`, `.catalystignore`, Linux `packages/`)
- [x] Deployed `project-mcp-fastapi` to Zoho Catalyst AppSail Development (`https://project-mcp-fastapi-50048929163.development.catalystappsail.in`)

## Pending
- [ ] Implement `app/core/{security.py,exceptions.py}` and `app/schemas/`
- [ ] Implement `app/llm/` (`base.py`, `krutrim_adapter.py`, `registry.py`, `normalizer.py`)
- [ ] Implement `app/services/chat_service.py` and `app/api/{chat.py,models.py}`
