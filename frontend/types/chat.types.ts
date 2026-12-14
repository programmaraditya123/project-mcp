export type ChatRole = "system" | "user" | "assistant" | "tool";
export type StorageBackend = "astra_db" | "cassandra" | "memory_fallback";

export interface ToolExecutionTrace {
  call_id: string; name: string; serverName?: string; description?: string;
  how_it_works?: string; arguments: Record<string, unknown>; result?: unknown;
  status: "running" | "ok" | "error"; latency_ms?: number;
}

export interface ChatMessageItem {
  id: string; role: "user" | "assistant"; content: string;
  provider?: string; model?: string; toolTraces?: ToolExecutionTrace[]; isStreaming?: boolean;
}

export interface ModelDescriptor { id: string; label: string; provider: string; description: string; }

export interface ModelCatalog {
  default_provider: string; default_model: string; configured: boolean; models: ModelDescriptor[];
}

export interface ToolCatalogItem {
  name: string; description: string; how_it_works: string; input_schema: Record<string, unknown>;
}

export interface ConversationRecord {
  conversation_id: string; user_id: string; title: string; pinned: boolean;
  provider: string; model: string; message_count: number; last_message_preview: string;
  created_at: string; updated_at: string;
}

export interface ConversationMessageRecord {
  message_id: string; conversation_id: string; user_id: string; role: "user" | "assistant";
  content: string; provider?: string | null; model?: string | null;
  tool_traces?: ToolExecutionTrace[]; sequence: number; created_at: string;
}

export interface ConversationsListPayload {
  user_id: string; storage_backend: StorageBackend; conversations: ConversationRecord[];
}

export interface ConversationDetailPayload {
  conversation: ConversationRecord; messages: ConversationMessageRecord[]; storage_backend: StorageBackend;
}

export interface UserChatLogEntry {
  log_id: string; user_id: string; username: string | null; conversation_id: string;
  request_id: string; question: string; answer: string; provider: string; model: string;
  tools_used: ToolExecutionTrace[]; storage_backend: StorageBackend; created_at: string;
}

export interface UserChatLogsPayload {
  user_id: string; storage_backend: StorageBackend; logs: UserChatLogEntry[];
}

export interface SseFrame { event: string; data: Record<string, unknown>; }
