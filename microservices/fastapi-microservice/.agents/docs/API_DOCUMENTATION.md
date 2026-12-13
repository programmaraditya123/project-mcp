# API Documentation — `fastapi-microservice`

Base URL: `http://localhost:8000` (internal service called by `fastify-backend`)
Required Header on `/internal/v1/*`: `x-internal-secret: <INTERNAL_SERVICE_SECRET>`

## Endpoints
- **`GET /health`** → `200` `{ "status": "ok", "provider": "krutrim", "model": "<active_model>" }`
- **`GET /internal/v1/models`** → `200` `{ "defaultProvider": "krutrim", "providers": [...] }`
- **`POST /internal/v1/chat/stream`**
  - Request: `{ "requestId": str, "provider"?: str, "model"?: str, "messages": [...], "tools": [...] }`
  - Response: `text/event-stream` emitting:
    - `event: token` → `{ "delta": "..." }`
    - `event: tool_call` → `{ "callId": "...", "name": "...", "arguments": {...} }`
    - `event: done` → `{ "finishReason": "stop" | "tool_calls", "usage": {...} }`
    - `event: error` → `{ "code": "...", "message": "..." }`
