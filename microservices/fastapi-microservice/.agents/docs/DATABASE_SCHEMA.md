# Data & Schema Contracts — `fastapi-microservice`

`fastapi-microservice` persists per-user chat Q&A and tool-usage audit logs to Apache Cassandra / DataStax Astra DB (with an automatic in-memory ring-buffer fallback when Cassandra/Astra credentials are not configured).

## Cassandra Keyspace & Table (`migrations/001_chat_tool_logs.cql`)
- **`project_mcp_logs.user_chat_logs`**: Partitioned by `user_id`, clustered by `created_at DESC`, storing `log_id`, `username`, `conversation_id`, `request_id`, `question`, `answer`, `provider`, `model`, `tools_used` (JSON list of tool names, arguments, outputs, latencies, and how-it-works explanations), and `created_at`.

## Core Pydantic v2 Schemas (`app/schemas/`)
- **`ChatMessage`:** `role` (`system` | `user` | `assistant` | `tool`), `content`, optional `tool_calls` / `tool_call_id` / `name`.
- **`ToolExecutionRecord`:** `call_id`, `name`, `description`, `how_it_works`, `arguments`, `result`, `status`, `latency_ms`.
- **`ChatStreamRequest`:** `request_id`, `user_id`, `username`, `conversation_id`, `provider`, `model`, `messages`, `enable_tools`, `max_tokens`.
- **`UserChatLogEntry`:** Per-user question, answer, provider/model, `tools_used`, `storage_backend`, `created_at`.
