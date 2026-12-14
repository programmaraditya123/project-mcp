import type { AppEnv } from "../../config/env.js";
import type { FetchLike } from "./chat.service.js";
import type {
  ConversationDetailResponse,
  ConversationRecord,
  ConversationsListResponse,
  ConversationUpdateBody,
} from "./conversation.schema.js";

const JSON_TIMEOUT_MS = 15_000;

/** Proxy per-user Cassandra conversation CRUD requests to fastapi-microservice. */
export function createConversationService(
  env: Pick<AppEnv, "FASTAPI_URL" | "INTERNAL_SERVICE_SECRET">,
  fetchFn: FetchLike = fetch
) {
  const baseUrl = env.FASTAPI_URL.replace(/\/+$/, "");

  const requestJson = async <T>(path: string, init: RequestInit, requestId: string): Promise<T> => {
    const res = await fetchFn(`${baseUrl}${path}`, {
      ...init,
      headers: {
        "content-type": "application/json",
        "x-internal-secret": env.INTERNAL_SERVICE_SECRET,
        "x-request-id": requestId,
      },
      signal: AbortSignal.timeout(JSON_TIMEOUT_MS),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw Object.assign(new Error(text || `FastAPI returned ${res.status}`), {
        statusCode: res.status === 404 ? 404 : 502,
        code: res.status === 404 ? "CONVERSATION_NOT_FOUND" : "UPSTREAM_ERROR",
      });
    }
    return (await res.json()) as T;
  };

  const list = (userId: string, limit: number, requestId: string) =>
    requestJson<ConversationsListResponse>(
      `/internal/v1/conversations/${encodeURIComponent(userId)}?limit=${limit}`,
      { method: "GET" },
      requestId
    );

  const get = (userId: string, conversationId: string, requestId: string) =>
    requestJson<ConversationDetailResponse>(
      `/internal/v1/conversations/${encodeURIComponent(userId)}/${encodeURIComponent(conversationId)}`,
      { method: "GET" },
      requestId
    );

  const update = (userId: string, conversationId: string, body: ConversationUpdateBody, requestId: string) =>
    requestJson<{ conversation: ConversationRecord; storage_backend: string }>(
      `/internal/v1/conversations/${encodeURIComponent(userId)}/${encodeURIComponent(conversationId)}`,
      { method: "PATCH", body: JSON.stringify(body) },
      requestId
    );

  const remove = (userId: string, conversationId: string, requestId: string) =>
    requestJson<{ deleted: boolean; conversation_id: string }>(
      `/internal/v1/conversations/${encodeURIComponent(userId)}/${encodeURIComponent(conversationId)}`,
      { method: "DELETE" },
      requestId
    );

  return { list, get, update, remove };
}
