export type ChatRole = "system" | "user" | "assistant" | "tool";

export interface ToolExecutionTrace {
  call_id: string;
  name: string;
  serverName?: string;
  description?: string;
  how_it_works?: string;
  arguments: Record<string, unknown>;
  result?: unknown;
  status: "running" | "ok" | "error";
  latency_ms?: number;
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  provider?: string;
  model?: string;
  toolTraces?: ToolExecutionTrace[];
  isStreaming?: boolean;
}

export interface ModelDescriptor {
  id: string;
  label: string;
  provider: string;
  description: string;
}

export interface ModelCatalog {
  default_provider: string;
  default_model: string;
  configured: boolean;
  models: ModelDescriptor[];
}

export interface ToolCatalogItem {
  name: string;
  description: string;
  how_it_works: string;
  input_schema: Record<string, unknown>;
}

export interface UserChatLogEntry {
  log_id: string;
  user_id: string;
  username: string | null;
  conversation_id: string;
  request_id: string;
  question: string;
  answer: string;
  provider: string;
  model: string;
  tools_used: ToolExecutionTrace[];
  storage_backend: "astra_db" | "cassandra" | "memory_fallback";
  created_at: string;
}

export interface UserChatLogsPayload {
  user_id: string;
  storage_backend: "astra_db" | "cassandra" | "memory_fallback";
  logs: UserChatLogEntry[];
}

export interface SseFrame {
  event: string;
  data: Record<string, unknown>;
}
