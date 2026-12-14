"use client";

import { create } from "zustand";
import type { ChatMessageItem, ConversationRecord, ModelCatalog, ToolCatalogItem, ToolExecutionTrace } from "@/types/chat.types";

export function createConversationId(): string {
  const rand = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `conv-${Date.now()}-${rand}`;
}

export interface ChatState {
  conversationId: string; messages: ChatMessageItem[]; conversations: ConversationRecord[];
  catalog: ModelCatalog | null; selectedProvider: string; selectedModel: string;
  tools: ToolCatalogItem[]; enableTools: boolean; storageBackend: string; isStreaming: boolean; error: string | null;
  setCatalog: (catalog: ModelCatalog) => void; setSelection: (provider: string, model: string) => void;
  setTools: (tools: ToolCatalogItem[]) => void; setEnableTools: (enabled: boolean) => void;
  setConversations: (backend: string, conversations: ConversationRecord[]) => void;
  upsertConversation: (conv: ConversationRecord) => void; removeConversation: (conversationId: string) => void;
  setError: (err: string | null) => void;
  startTurn: (userMsg: ChatMessageItem, assistantMsg: ChatMessageItem) => void;
  appendToken: (assistantId: string, delta: string) => void;
  upsertToolTrace: (assistantId: string, trace: ToolExecutionTrace) => void;
  finishTurn: (assistantId: string, provider?: string, model?: string) => void;
  loadConversation: (conversationId: string, messages: ChatMessageItem[]) => void;
  resetConversation: () => void;
}

/** Zustand store managing Krutrim chat turns, model selection, MCP tool traces, and Cassandra conversations. */
export const useChatStore = create<ChatState>((set) => ({
  conversationId: createConversationId(), messages: [], conversations: [], catalog: null,
  selectedProvider: "krutrim", selectedModel: "gpt-oss-120b", tools: [], enableTools: true,
  storageBackend: "memory_fallback", isStreaming: false, error: null,
  setCatalog: (catalog) => set({ catalog, selectedProvider: catalog.default_provider, selectedModel: catalog.default_model }),
  setSelection: (selectedProvider, selectedModel) => set({ selectedProvider, selectedModel }),
  setTools: (tools) => set({ tools }),
  setEnableTools: (enableTools) => set({ enableTools }),
  setConversations: (storageBackend, conversations) => set({ storageBackend, conversations }),
  upsertConversation: (conv) => set((s) => ({ conversations: [conv, ...s.conversations.filter((c) => c.conversation_id !== conv.conversation_id)] })),
  removeConversation: (conversationId) => set((s) => ({
    conversations: s.conversations.filter((c) => c.conversation_id !== conversationId),
    ...(s.conversationId === conversationId ? { conversationId: createConversationId(), messages: [], error: null } : {}),
  })),
  setError: (error) => set({ error, isStreaming: false }),
  startTurn: (userMsg, assistantMsg) => set((s) => ({ messages: [...s.messages, userMsg, assistantMsg], isStreaming: true, error: null })),
  appendToken: (id, delta) => set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, content: m.content + delta } : m)) })),
  upsertToolTrace: (id, trace) => set((s) => ({
    messages: s.messages.map((m) => {
      if (m.id !== id) return m;
      const list = m.toolTraces ?? [];
      const has = list.some((t) => t.call_id === trace.call_id);
      return { ...m, toolTraces: has ? list.map((t) => (t.call_id === trace.call_id ? trace : t)) : [...list, trace] };
    }),
  })),
  finishTurn: (id, provider, model) => set((s) => ({ isStreaming: false, messages: s.messages.map((m) => (m.id === id ? { ...m, isStreaming: false, provider, model } : m)) })),
  loadConversation: (conversationId, messages) => set({ conversationId, messages, error: null, isStreaming: false }),
  resetConversation: () => set({ conversationId: createConversationId(), messages: [], error: null, isStreaming: false }),
}));
