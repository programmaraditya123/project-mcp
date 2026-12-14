# API Documentation — `fastapi-microservice`

Base URL: `http://localhost:8000` (internal AI & MCP orchestration service called by `fastify-backend`)
Required Header on `/internal/v1/*`: `x-internal-secret: <INTERNAL_SERVICE_SECRET>`

## Public Liveness Endpoints
- **`GET /`**, **`GET /health`**, **`GET /api/v1/live`** → `200` `{ "status": "ok", "service": "fastapi-microservice", "environment": "...", "message": "your fastapi backend is live", "provider": "krutrim", "model": "gpt-oss-120b", "log_backend": "..." }`

## Internal Orchestration Endpoints
- **`GET /internal/v1/models`** → `200` `{ "default_provider": "krutrim", "default_model": "gpt-oss-120b", "configured": true, "models": [...] }`
- **`POST /internal/v1/models/select`** → `{ "provider": "krutrim", "model": "<model_id>" }`
- **`GET /internal/v1/tools`** → `200` `[{ "name", "description", "how_it_works", "input_schema" }]`
- **`POST /internal/v1/chat/stream`**
  - Request: `{ "request_id", "user_id", "username"?, "conversation_id", "provider"?, "model"?, "messages": [...], "enable_tools": true, "external_tools"?: [{ "qualified_name", "server_id", "server_name", "tool_name", "description", "input_schema" }], "tool_callback_url"?: str }`
  - Executes both built-in Python MCP tools and user-authenticated external MCP tools (via `tool_callback_url` on `fastify-backend`), emitting `token`, `tool_call`, `tool_result`, `done`, `error` SSE events and persisting all Q&A + tool traces to Astra DB / Cassandra.
- **`GET /internal/v1/logs/{user_id}`** → `200` `{ "user_id", "storage_backend", "logs": [...] }`
