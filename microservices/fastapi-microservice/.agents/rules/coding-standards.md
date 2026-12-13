# Coding Standards — `fastapi-microservice`

## Strict 40–80 Line Rule
- **Every `.py` file MUST be 40–80 lines (inclusive).**
- Keep each module cohesive and single-purpose: split schemas, LLM adapters, normalizers, and service helpers cleanly so no file exceeds 80 lines or drops below 40 lines.

## Python & FastAPI Conventions
- Python 3.12+, full type annotations, Pydantic v2 (`BaseModel`, `BaseSettings`) for all config and I/O schemas.
- Use `async def` with `httpx.AsyncClient` (connection-pooled via lifespan, explicit timeouts) for outbound LLM calls; never use blocking `requests`.
- Stream responses via FastAPI `StreamingResponse` (`text/event-stream`) emitting normalized JSON events (`token`, `tool_call`, `done`, `error`).
- Propagate `x-request-id` in logs and error payloads; never expose stack traces in HTTP responses.
