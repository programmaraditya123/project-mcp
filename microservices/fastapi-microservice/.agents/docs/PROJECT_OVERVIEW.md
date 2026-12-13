# Project Overview — `fastapi-microservice`

`fastapi-microservice` is the Python AI/LLM orchestration engine for **Project-MCP** (port `8000`, deployed on **Zoho Catalyst**).

## Core Capabilities
1. **Pluggable LLM Engine (`app/llm/`):** Defaults to **Krutrim** while abstracting chat completion, streaming, and tool-calling behind a uniform interface (`BaseLLMAdapter`) so models or providers can be swapped at any time via config or per-request model selection.
2. **Streaming Tool-Calling Loop (`app/services/chat_service.py`):** Accepts conversation context and MCP tool schemas from `fastify-backend`, streams LLM tokens and `tool_call` events via SSE, and accepts tool results for follow-up synthesis.
3. **Python MCP Tools (`app/mcp/`):** Hosts optional Python-native MCP tools via the official `mcp` Python SDK.
