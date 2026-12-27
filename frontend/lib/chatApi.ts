import type { AuthSessionResponse } from "../types/auth";

export interface GatewayToolInvocation {
  tool_id: string; tool_name: string; kind: "mcp_tool" | "builtin_service" | "external_api";
  confidence: number; required_inputs: string[];
}

export interface ChatSendApiResponse {
  conversation_id: string; intent: "tool_action" | "chat"; skip_llm: boolean;
  tokens_used: number; estimated_tokens_saved: number; provider: string;
  tool_invocation: GatewayToolInvocation | null; storage_backend: string;
  assistant_message: { message_id: string; content: string; created_at: string };
}

export interface SavedConversationItem {
  conversation_id: string; user_id: string; title: string; last_message_preview: string; updated_at: string;
}

export interface SavedMessageItem {
  message_id: string; conversation_id: string; role: "user" | "assistant" | "system";
  content: string; tool_id?: string | null; created_at: string;
}

export interface VoiceProviderItem { id: string; name: string; recommended: boolean; free_tier: string; env_key: string; configured: boolean; }
export interface VoiceChallenge { challenge_id: string; phrase: string; expires_in_seconds: number; }
export interface VoiceVerifyResult extends Partial<AuthSessionResponse> {
  verified: boolean; transcript: string; passphrase_score: number; speaker_score: number; provider: string; message: string;
}

async function callJson<T>(path: string, init: RequestInit = {}, accessToken?: string | null): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  const res = await fetch(path, { ...init, headers, credentials: "include", cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as T & { detail?: string; message?: string };
  if (!res.ok) throw new Error(data.detail ?? data.message ?? `Request failed (${res.status})`);
  return data;
}

export const chatApi = {
  sendMessage(input: { message: string; conversationId?: string | null; accessToken?: string | null }): Promise<ChatSendApiResponse> {
    return callJson<ChatSendApiResponse>("/api/v1/chat/send", { method: "POST", body: JSON.stringify({ message: input.message, conversation_id: input.conversationId ?? null }) }, input.accessToken);
  },
  listConversations(accessToken: string): Promise<SavedConversationItem[]> {
    return callJson<SavedConversationItem[]>("/api/v1/chat/conversations", { method: "GET" }, accessToken);
  },
  getConversationMessages(conversationId: string, accessToken: string): Promise<{ conversation_id: string; messages: SavedMessageItem[] }> {
    return callJson(`/api/v1/chat/conversations/${encodeURIComponent(conversationId)}/messages`, { method: "GET" }, accessToken);
  },
  getVoiceProviders: () => callJson<VoiceProviderItem[]>("/api/v1/voice/providers"),
  createVoiceChallenge: () => callJson<VoiceChallenge>("/api/v1/voice/challenge", { method: "POST", body: "{}" }),
  verifyVoice(input: { user_id: string; username?: string; challenge_phrase: string; audio_base64: string; mime_type?: string }): Promise<VoiceVerifyResult> {
    return callJson<VoiceVerifyResult>("/api/v1/voice/verify", { method: "POST", body: JSON.stringify({ ...input, mime_type: input.mime_type ?? "audio/webm" }) });
  },
};
