# API Documentation — `fastapi-microservice`

Base URL: `http://localhost:8000` (internal AI & MCP orchestration service called by `fastify-backend`)
Required Header on `/internal/v1/*`: `x-internal-secret: <INTERNAL_SERVICE_SECRET>`

## Public Liveness Endpoints
- **`GET /`**, **`GET /health`**, **`GET /api/v1/live`** → `200` `{ "status": "ok", "service": "fastapi-microservice", "environment": "...", "message": "your fastapi backend is live", "provider": "krutrim", "model": "gpt-oss-120b", "log_backend": "..." }`

## Internal Orchestration Endpoints
- **`GET /internal/v1/models`** → `200` `{ "defaultProvider": "krutrim", "defaultModel": "gpt-oss-120b", "models": [...] }`
- **`POST /internal/v1/models/select`** → `{ "provider": "krutrim", "model": "<model_id>" }`
- **`GET /internal/v1/tools`** → `200` `{ "tools": [{ "name", "description", "howItWorks", "inputSchema" }] }`
- **`POST /internal/v1/chat/stream`**
  - Request: `{ "requestId", "userId", "username"?, "conversationId", "provider"?, "model"?, "messages": [...], "enableTools": true }`
  - Response: `text/event-stream` emitting `token`, `tool_call`, `tool_result`, `done`, `error`.
- **`GET /internal/v1/logs/{user_id}`** → `200` `{ "userId", "storageBackend", "logs": [...] }`
