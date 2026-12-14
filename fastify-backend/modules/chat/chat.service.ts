import type { AppEnv } from "../../config/env.js";
import type { ExternalToolForLlm } from "../mcp/mcp.types.js";
import type {
  ChatStreamBody,
  ModelCatalogResponse,
  ModelSelectBody,
  ToolDescriptor,
  UserChatLogsResponse,
} from "./chat.types.js";

export type FetchLike = typeof fetch;

const JSON_TIMEOUT_MS = 15_000;
const STREAM_TIMEOUT_MS = 120_000;

/** Proxy authenticated chat, model, tool, and log calls to fastapi-microservice. */
export function createChatService(
  env: Pick<AppEnv, "FASTAPI_URL" | "INTERNAL_SERVICE_SECRET">,
  fetchFn: FetchLike = fetch
) {
  const baseUrl = env.FASTAPI_URL.replace(/\/+$/, "");

  const buildHeaders = (requestId: string): Record<string, string> => ({
    "content-type": "application/json",
    "x-internal-secret": env.INTERNAL_SERVICE_SECRET,
    "x-request-id": requestId,
  });

  const requestJson = async <T>(path: string, init: RequestInit, requestId: string): Promise<T> => {
    const res = await fetchFn(`${baseUrl}${path}`, {
      ...init,
      headers: buildHeaders(requestId),
      signal: AbortSignal.timeout(JSON_TIMEOUT_MS),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw Object.assign(new Error(text || `FastAPI returned ${res.status}`), { statusCode: 502, code: "UPSTREAM_ERROR" });
    }
    return (await res.json()) as T;
  };

  const listModels = (requestId: string) =>
    requestJson<ModelCatalogResponse>("/internal/v1/models", { method: "GET" }, requestId);
  const selectModel = (body: ModelSelectBody, requestId: string) =>
    requestJson<ModelCatalogResponse>("/internal/v1/models/select", { method: "POST", body: JSON.stringify(body) }, requestId);
  const listTools = (requestId: string) =>
    requestJson<ToolDescriptor[]>("/internal/v1/tools", { method: "GET" }, requestId);
  const getUserLogs = (userId: string, limit: number, requestId: string) =>
    requestJson<UserChatLogsResponse>(`/internal/v1/logs/${encodeURIComponent(userId)}?limit=${limit}`, { method: "GET" }, requestId);

  const openChatStream = async (
    payload: { userId: string; username: string | null; body: ChatStreamBody; externalTools?: ExternalToolForLlm[]; toolCallbackUrl?: string },
    requestId: string
  ): Promise<Response> => {
    const res = await fetchFn(`${baseUrl}/internal/v1/chat/stream`, {
      method: "POST",
      headers: buildHeaders(requestId),
      body: JSON.stringify({
        request_id: requestId, user_id: payload.userId, username: payload.username,
        conversation_id: payload.body.conversationId, provider: payload.body.provider, model: payload.body.model,
        messages: payload.body.messages, enable_tools: payload.body.enableTools ?? true, max_tokens: payload.body.maxTokens ?? 2048,
        external_tools: payload.externalTools ?? [], tool_callback_url: payload.toolCallbackUrl,
      }),
      signal: AbortSignal.timeout(STREAM_TIMEOUT_MS),
    });
    if (!res.ok || !res.body) {
      throw Object.assign(new Error(`Upstream AI stream failed (${res.status})`), { statusCode: 502, code: "UPSTREAM_STREAM_ERROR" });
    }
    return res;
  };

  return { listModels, selectModel, listTools, getUserLogs, openChatStream };
}
