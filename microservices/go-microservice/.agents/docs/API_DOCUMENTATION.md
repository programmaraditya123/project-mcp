# API Documentation — `go-microservice`

Base URL: `http://localhost:8080` (internal service called by `fastify-backend`)
Required Header on `/internal/v1/*`: `x-internal-secret: <INTERNAL_SERVICE_SECRET>`

## Endpoints
- **`GET /health`** → `200` `{ "status": "ok", "cassandra": "ok" }`
- **`POST /internal/v1/logs`**
  - Request: `{ "events": [{ "category": "auth" | "mcp_tool" | "api", "action": str, "userId"?: str, "username"?: str, "requestId": str, "status": "ok" | "error", "latencyMs"?: int, "metadata"?: object, "timestamp"?: iso8601 }] }`
  - Response: `202` `{ "accepted": int }`
- **`GET /internal/v1/logs?category=auth&eventDate=2026-12-13&userId=...&limit=50`**
  - Response: `200` `{ "items": [...], "nextPageState"?: str }`
