"use client";

import { useCallback, useEffect, useRef } from "react";
import { fetchModelCatalog, fetchToolsCatalog, selectActiveModel, streamChatTurn } from "@/services/chatService";
import { deleteConversationRecord, fetchConversationDetail, fetchConversations, updateConversationMeta } from "@/services/conversationService";
import { useChatStore } from "@/stores/chatStore";
import type { SseFrame, ToolExecutionTrace } from "@/types/chat.types";

/** Orchestrate Krutrim streaming, model switching, and separate Cassandra conversation history. */
export function useChat() {
  const store = useChatStore();
  const abortRef = useRef<AbortController | null>(null);

  const refreshConversations = useCallback(async () => {
    const payload = await fetchConversations(50);
    store.setConversations(payload.storage_backend, payload.conversations);
  }, [store]);

  useEffect(() => {
    void Promise.all([fetchModelCatalog(), fetchToolsCatalog(), fetchConversations(50)])
      .then(([catalog, tools, convs]) => {
        store.setCatalog(catalog); store.setTools(tools); store.setConversations(convs.storage_backend, convs.conversations);
      }).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchModel = useCallback(async (provider: string, model: string) => {
    store.setSelection(provider, model);
    try { store.setCatalog(await selectActiveModel(provider, model)); }
    catch (err) { store.setError(err instanceof Error ? err.message : "Failed to switch AI model"); }
  }, [store]);

  const selectConversation = useCallback(async (conversationId: string) => {
    try {
      const d = await fetchConversationDetail(conversationId);
      store.loadConversation(d.conversation.conversation_id, d.messages.map((m) => ({
        id: m.message_id, role: m.role, content: m.content, provider: m.provider ?? undefined, model: m.model ?? undefined, toolTraces: m.tool_traces,
      })));
    } catch (err) { store.setError(err instanceof Error ? err.message : "Failed to load conversation"); }
  }, [store]);

  const togglePinConversation = useCallback(async (conversationId: string, pinned: boolean) => {
    try { store.upsertConversation((await updateConversationMeta(conversationId, { pinned })).conversation); }
    catch (err) { store.setError(err instanceof Error ? err.message : "Failed to update conversation"); }
  }, [store]);

  const deleteConversation = useCallback(async (conversationId: string) => {
    try { await deleteConversationRecord(conversationId); store.removeConversation(conversationId); }
    catch (err) { store.setError(err instanceof Error ? err.message : "Failed to delete conversation"); }
  }, [store]);

  const sendMessage = useCallback(async (rawText: string) => {
    const text = rawText.trim();
    if (!text || store.isStreaming) return;
    const history = [...store.messages.map((m) => ({ role: m.role, content: m.content })), { role: "user" as const, content: text }];
    const assistantId = `a-${Date.now() + 1}`;
    store.startTurn({ id: `u-${Date.now()}`, role: "user", content: text }, { id: assistantId, role: "assistant", content: "", isStreaming: true, toolTraces: [] });
    const controller = new AbortController();
    abortRef.current = controller;
    const onEvent = (frame: SseFrame) => {
      if (frame.event === "token") store.appendToken(assistantId, String(frame.data.delta ?? ""));
      if (frame.event === "tool_call") store.upsertToolTrace(assistantId, { call_id: String(frame.data.callId), name: String(frame.data.name), serverName: typeof frame.data.serverName === "string" ? frame.data.serverName : undefined, arguments: (frame.data.arguments as Record<string, unknown>) ?? {}, status: "running" });
      if (frame.event === "tool_result") store.upsertToolTrace(assistantId, frame.data as unknown as ToolExecutionTrace);
      if (frame.event === "error") store.setError(String(frame.data.message ?? "AI request failed"));
      if (frame.event === "done") store.finishTurn(assistantId, String(frame.data.provider ?? store.selectedProvider), String(frame.data.model ?? store.selectedModel));
    };
    try {
      await streamChatTurn({ conversationId: store.conversationId, provider: store.selectedProvider, model: store.selectedModel, messages: history, enableTools: store.enableTools }, onEvent, controller.signal);
      store.finishTurn(assistantId, store.selectedProvider, store.selectedModel);
      void refreshConversations().catch(() => undefined);
    } catch (err) {
      if (!controller.signal.aborted) store.setError(err instanceof Error ? err.message : "Streaming failed");
      store.finishTurn(assistantId, store.selectedProvider, store.selectedModel);
    } finally { abortRef.current = null; }
  }, [store, refreshConversations]);

  return { ...store, sendMessage, switchModel, selectConversation, togglePinConversation, deleteConversation, refreshConversations, stopStreaming: () => abortRef.current?.abort() };
}
