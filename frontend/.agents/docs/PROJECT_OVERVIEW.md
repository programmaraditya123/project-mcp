# Project Overview — `frontend`

`frontend` is the Next.js 16 conversational web interface for **Project-MCP**, designed with the clean, focused UX of **Gemini, Claude, and ChatGPT**.

## Core User Experience
1. **Conversational Workspace:** Collapsible left sidebar (conversation history + new chat + MCP servers link), centered welcome state with prompt suggestions, and smooth auto-scrolling message thread.
2. **Live Streaming & Tool Visibility:** Real-time SSE token rendering, Markdown + syntax-highlighted code blocks (`shiki`), and expandable MCP tool-call cards showing tool name, arguments, and execution result.
3. **Authentication UX:** Clean login/signup screens featuring live debounced duplicate-username feedback powered by `fastify-backend`'s RedisBloom endpoint.
4. **Styling Craft:** Custom theme tokens (`globals.scss`), modular `*.module.scss` stylesheets, and crisp custom inline SVG icons.
