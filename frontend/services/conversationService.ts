import { apiRequest } from "@/services/apiClient";
import type {
  ConversationDetailPayload,
  ConversationRecord,
  ConversationsListPayload,
} from "@/types/chat.types";

/** Fetch user's stored conversations from Cassandra via fastify-backend. */
export async function fetchConversations(limit = 50): Promise<ConversationsListPayload> {
  return apiRequest<ConversationsListPayload>(`/chat/conversations?limit=${limit}`, {
    method: "GET",
  });
}

/** Fetch one conversation and its ordered message timeline from Cassandra. */
export async function fetchConversationDetail(
  conversationId: string
): Promise<ConversationDetailPayload> {
  return apiRequest<ConversationDetailPayload>(
    `/chat/conversations/${encodeURIComponent(conversationId)}`,
    { method: "GET" }
  );
}

/** Rename or pin/unpin a persisted conversation in Cassandra. */
export async function updateConversationMeta(
  conversationId: string,
  patch: { title?: string; pinned?: boolean }
): Promise<{ conversation: ConversationRecord }> {
  return apiRequest<{ conversation: ConversationRecord }>(
    `/chat/conversations/${encodeURIComponent(conversationId)}`,
    { method: "PATCH", body: patch }
  );
}

/** Delete a conversation and its stored messages from Cassandra. */
export async function deleteConversationRecord(
  conversationId: string
): Promise<{ deleted: boolean; conversation_id: string }> {
  return apiRequest<{ deleted: boolean; conversation_id: string }>(
    `/chat/conversations/${encodeURIComponent(conversationId)}`,
    { method: "DELETE" }
  );
}
