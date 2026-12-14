import { readSseStream } from "@/lib/sseParser";
import { API_BASE_URL, apiRequest } from "@/services/apiClient";
import { refreshSession } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import type {
  ModelCatalog,
  SseFrame,
  ToolCatalogItem,
  UserChatLogsPayload,
} from "@/types/chat.types";

/** Fetch active AI provider/model catalog from fastify-backend -> FastAPI. */
export async function fetchModelCatalog(): Promise<ModelCatalog> {
  return apiRequest<ModelCatalog>("/chat/models", { method: "GET" });
}

/** Persist a runtime provider/model switch on fastapi-microservice. */
export async function selectActiveModel(provider: string, model: string): Promise<ModelCatalog> {
  return apiRequest<ModelCatalog>("/chat/models/select", {
    method: "POST",
    body: { provider, model },
  });
}

/** Fetch registered MCP tools and how each works. */
export async function fetchToolsCatalog(): Promise<ToolCatalogItem[]> {
  const data = await apiRequest<{ tools: ToolCatalogItem[] }>("/chat/tools", { method: "GET" });
  return data.tools;
}

/** Fetch per-user Cassandra Q&A and MCP tool execution logs. */
export async function fetchUserChatLogs(limit = 25): Promise<UserChatLogsPayload> {
  return apiRequest<UserChatLogsPayload>(`/chat/logs?limit=${limit}`, { method: "GET" });
}

export interface StreamTurnParams {
  conversationId: string;
  provider?: string;
  model?: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  enableTools: boolean;
}

/** Open an authenticated SSE chat + tool-calling stream via fastify-backend. */
export async function streamChatTurn(
  params: StreamTurnParams,
  onEvent: (frame: SseFrame) => void,
  signal?: AbortSignal
): Promise<void> {
  const openStream = (token: string | null) =>
    fetch(`${API_BASE_URL}/chat/stream`, {
      method: "POST",
      credentials: "include",
      signal,
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(params),
    });

  let res = await openStream(useAuthStore.getState().accessToken);
  if (res.status === 401) {
    try {
      const refreshed = await refreshSession();
      useAuthStore.getState().setSession(refreshed);
      res = await openStream(refreshed.accessToken);
    } catch {
      useAuthStore.getState().clearSession();
      throw new Error("Session expired. Please sign in again.");
    }
  }
  if (!res.ok || !res.body) {
    throw new Error(`Chat stream failed (${res.status})`);
  }
  await readSseStream(res.body, onEvent, signal);
}
