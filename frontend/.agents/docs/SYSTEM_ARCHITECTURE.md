# System Architecture — `frontend`

`frontend` runs on port `3000` locally and deploys manually to **Vercel**. All network calls target `fastify-backend` (`NEXT_PUBLIC_API_URL`, default `http://localhost:4000/api/v1`).

```text
frontend/
├── app/                 # App Router pages: /, /login, /register, /chat/[id], /mcp
├── components/
│   ├── icons/           # Custom SVG icon components
│   ├── sidebar/         # Conversation list, user menu, new-chat trigger
│   ├── chat/            # MessageList, MessageBubble, Composer, ToolCallCard, CodeBlock
│   ├── auth/            # LoginForm, RegisterForm (live username availability)
│   └── mcp/             # MCPServerList, MCPServerModal
├── hooks/               # useChatStream.ts, useAuth.ts, useUsernameCheck.ts
├── services/            # authService.ts, chatService.ts, mcpService.ts, apiClient.ts
├── stores/              # authStore.ts, chatStore.ts, uiStore.ts (Zustand)
├── lib/                 # sseParser.ts, markdownConfig.ts
└── types/               # auth.types.ts, chat.types.ts, mcp.types.ts
```
