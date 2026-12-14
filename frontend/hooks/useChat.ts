"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  fetchModelCatalog,
  fetchToolsCatalog,
  fetchUserChatLogs,
  selectActiveModel,
  streamChatTurn,
} from "@/services/chatService";
import { useChatStore } from "@/stores/chatStore";
import type { SseFrame, ToolExecutionTrace } from "@/types/chat.types";

/** Orchestrate Krutrim chat streaming, model switching, MCP tool cards, and Cassandra logs. */
export function useChat() {
  const store = useChatStore();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    void Promise.all([fetchModelCatalog(), fetchToolsCatalog(), fetchUserChatLogs(25)])
      .then(([catalog, tools, logsPayload]) => {
        store.setCatalog(catalog);
        store.setTools(tools);
        store.setLogs(logsPayload.storage_backend, logsPayload.logs);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshLogs = useCallback(async () => {
    const logsPayload = await fetchUserChatLogs(25);
    store.setLogs(logsPayload.storage_backend, logsPayload.logs);
  }, [store]);

  const switchModel = useCallback(async (provider: string, model: string) => {
    store.setSelection(provider, model);
    try {
      store.setCatalog(await selectActiveModel(provider, model));
    } catch (err) {
      store.setError(err instanceof Error ? err.message : "Failed to switch AI model");
    }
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
      void refreshLogs().catch(() => undefined);
    } catch (err) {
      if (!controller.signal.aborted) store.setError(err instanceof Error ? err.message : "Streaming failed");
      store.finishTurn(assistantId, store.selectedProvider, store.selectedModel);
    } finally {
      abortRef.current = null;
    }
  }, [store, refreshLogs]);

  return { ...store, sendMessage, switchModel, refreshLogs, stopStreaming: () => abortRef.current?.abort() };
}
