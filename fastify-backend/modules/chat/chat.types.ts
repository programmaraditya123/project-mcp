export interface ChatMessagePayload {
  role: "system" | "user" | "assistant" | "tool";
  content?: string | null;
  tool_calls?: Array<Record<string, unknown>>;
  tool_call_id?: string;
  name?: string;
}

export interface ChatStreamBody {
  conversationId: string;
  provider?: string;
  model?: string;
  messages: ChatMessagePayload[];
  enableTools?: boolean;
  maxTokens?: number;
}

export interface ModelSelectBody {
  provider: string;
  model: string;
}

export interface ModelDescriptor {
  id: string;
  label: string;
  provider: string;
  description: string;
}

export interface ModelCatalogResponse {
  default_provider: string;
  default_model: string;
  configured: boolean;
  models: ModelDescriptor[];
}

export interface ToolDescriptor {
  name: string;
  description: string;
  how_it_works: string;
  input_schema: Record<string, unknown>;
}

export interface UserChatLogsResponse {
  user_id: string;
  storage_backend: "astra_db" | "cassandra" | "memory_fallback";
  logs: Array<Record<string, unknown>>;
}
