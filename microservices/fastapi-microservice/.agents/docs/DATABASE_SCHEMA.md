# Data & Schema Contracts — `fastapi-microservice`

`fastapi-microservice` is stateless and owns **no** database tables (Neon PostgreSQL belongs to `fastify-backend`; Cassandra belongs to `go-microservice`).

## Core Pydantic v2 Schemas (`app/schemas/`)
- **`ChatMessage`:** `role` (`system` | `user` | `assistant` | `tool`), `content`, optional `tool_calls` / `tool_call_id`.
- **`MCPToolDefinition`:** `name`, `description`, `input_schema` (JSON Schema dict forwarded from `fastify-backend`).
- **`ChatStreamRequest`:** `request_id`, `provider` (optional override), `model` (optional override), `messages`, `tools`, `max_tokens`.
- **`NormalizedStreamChunk`:** Unified internal event model (`token`, `tool_call`, `done`, `error`) returned by every `BaseLLMAdapter`.
