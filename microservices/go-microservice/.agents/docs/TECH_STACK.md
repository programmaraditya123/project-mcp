# TECH_STACK.md

# Project-MCP — Technology Stack & Engineering Standards

**Document Version:** 1.0  
**Project:** Project-MCP  
**Purpose:** Technical source of truth for all AI agents and developers.

---

## 1. Project Overview

Project-MCP is an AI-powered conversational application similar to ChatGPT, designed specifically for interacting with MCP (Model Context Protocol) tools.

Users can communicate with AI models through a chat interface. The AI can understand user requests, identify relevant MCP tools, request their execution through the backend, and generate responses using tool results.

### Core Capabilities

- AI-powered conversational interface.
- MCP tool discovery and execution.
- Integration with multiple MCP servers.
- AI model integration.
- Streaming AI responses.
- Tool execution visibility.
- Conversation and message history.
- Authentication and user management.
- Extensible tool ecosystem.

---

## 2. Technology Stack

### Backend

**Framework: Fastify**

Fastify is responsible for backend operations and MCP-related functionality.

Responsibilities:
- MCP protocol implementation and communication.
- MCP server connectivity.
- Tool discovery and registration.
- Tool invocation and execution.
- Tool input validation.
- MCP authentication and authorization integration.
- AI orchestration API integration.
- Chat backend APIs.
- Streaming response coordination.
- Error handling and logging.

**Important:** MCP operations must be managed by the Fastify backend. The frontend must never directly execute privileged MCP operations.

MCP SDK/library: TBD  
Runtime: TBD  
Language: TBD

### Frontend

Framework: TBD

Responsibilities:
- ChatGPT-like conversational interface.
- Conversation sidebar.
- Message rendering.
- Streaming response rendering.
- Tool execution status and results.
- Markdown and code rendering.
- User authentication interface.
- Conversation history.

The frontend communicates with backend APIs and must not contain MCP server credentials.

### AI / LLM Layer

AI provider: TBD

Responsibilities:
- Understand user messages.
- Determine whether tools are required.
- Select appropriate MCP tools.
- Generate tool-call arguments.
- Interpret tool execution results.
- Generate final conversational responses.

Model integration must remain modular so additional AI providers can be integrated without rewriting the MCP infrastructure.


### Database

**Database: Neon PostgreSQL**

Provider: Neon
Database Engine: PostgreSQL

Responsibilities:
- User accounts and profiles.
- Conversations and messages.
- MCP server configurations.
- Tool execution history.
- User preferences.
- Authentication and session records.

Engineering standards:
- Use PostgreSQL relational modeling.
- Use database migrations for schema changes.
- Use indexes for frequently queried fields.
- Use transactions for operations requiring consistency.
- Use connection pooling appropriately.
- Store database credentials in environment variables.
- Never expose database credentials to the frontend.

Connection:
Fastify Backend → Neon PostgreSQL


### Caching and Queue

Caching: TBD  
Message broker / queue: TBD

These technologies should be introduced only when justified by performance, concurrency or reliability requirements.

---

## 3. Core Architecture Boundaries

Maintain strict separation of responsibilities.

### Frontend Layer
Responsible for user interaction and presentation.

### Fastify Backend Layer
Responsible for API handling, MCP operations, tool execution, validation, security and backend orchestration.

### AI Provider Layer
Responsible for model inference, tool selection and natural-language generation.

### MCP Server Layer
External or internal MCP servers expose tools that can be discovered and invoked.

### Database Layer
Responsible for persistent application data.

No layer should unnecessarily duplicate another layer's responsibilities.

---

## 4. MCP Engineering Standards

1. Follow the official Model Context Protocol specification.
2. Keep MCP operations inside the backend.
3. Separate MCP client connections from tool execution logic.
4. Validate tool arguments before execution.
5. Handle MCP connection failures and timeouts.
6. Support appropriate MCP transport mechanisms.
7. Preserve tool metadata and structured results.
8. Never expose MCP credentials to the frontend.
9. Implement proper permission checks before tool execution.
10. Log tool execution status without exposing sensitive information.

MCP SDK selection and supported protocol capabilities must be documented once finalized.

---

## 5. AI Integration Standards

1. Keep AI provider integrations modular.
2. Separate model communication from business logic.
3. Support tool calling where the selected model supports it.
4. Normalize provider responses through a common internal interface.
5. Handle model errors, timeouts and rate limits.
6. Preserve conversation context appropriately.
7. Avoid unnecessary repeated model calls.
8. Never assume a model supports a feature without verifying its capabilities.

---

## 6. Security Standards

- Store secrets in environment variables.
- Maintain an `.env.example` file.
- Never commit real credentials.
- Validate all incoming API requests.
- Authenticate protected endpoints.
- Authorize every sensitive tool execution.
- Apply request size and rate limits.
- Protect against unauthorized MCP server connections.
- Avoid logging access tokens and sensitive tool arguments.
- Use secure session and token management.

---

## 7. Performance Standards

- Use asynchronous I/O for network operations.
- Avoid blocking the Node.js event loop.
- Support streaming where appropriate.
- Configure request and execution timeouts.
- Reuse connections where supported.
- Avoid unnecessary database queries.
- Handle concurrent tool executions safely.
- Implement cancellation and cleanup for abandoned operations where supported.

---

## 8. Code Quality Standards

- Follow the existing project language and conventions.
- Use modular and maintainable architecture.
- Keep controllers, services and infrastructure separate.
- Validate inputs at system boundaries.
- Use centralized error handling.
- Avoid unnecessary dependencies.
- Write unit and integration tests.
- Document public APIs and important architectural decisions.

---

## 9. Dependency Management

Every new dependency must have:
- A clear technical purpose.
- A justification for its selection.
- Compatibility with the existing stack.
- A security and maintenance assessment.

Do not replace existing dependencies or frameworks without approval.

---

## 10. Technology Decision Register

The following technologies are not yet confirmed and must not be assumed by AI agents.

| Component | Decision |
|---|---|
| Backend framework | Fastify |
| MCP backend ownership | Fastify |
| Backend language | TBD |
| Frontend framework | TBD |
| AI model provider | TBD |
| AI orchestration library | TBD |
| MCP SDK | TBD |
| Database | TBD |
| Cache | TBD |
| Queue | TBD |
| Authentication | TBD |
| Deployment platform | TBD |
| Testing framework | TBD |

---

## 11. Instructions for AI Agents

Before implementing any feature:

1. Read this document.
2. Inspect the actual repository.
3. Follow the established technology decisions.
4. Do not introduce an alternative framework without approval.
5. Do not assume TBD technologies have been selected.
6. Maintain clear separation between frontend, AI integration and MCP execution.
7. Update this document whenever an approved technology decision changes.
8. Record the reason for every significant technology change in `docs/DECISIONS.md`.

**Golden Rule:** The actual implementation and approved architecture must remain consistent with this document. Never silently change the project's technology stack.