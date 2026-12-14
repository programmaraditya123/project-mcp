"use client";

import { create } from "zustand";
import type {
  ChatMessageItem,
  ModelCatalog,
  ToolCatalogItem,
  ToolExecutionTrace,
  UserChatLogEntry,
} from "@/types/chat.types";

export interface ChatState {
  conversationId: string;
  messages: ChatMessageItem[];
  catalog: ModelCatalog | null;
  selectedProvider: string;
  selectedModel: string;
  tools: ToolCatalogItem[];
  enableTools: boolean;
  logs: UserChatLogEntry[];
  storageBackend: string;
  isStreaming: boolean;
  drawerOpen: boolean;
  error: string | null;
  setCatalog: (catalog: ModelCatalog) => void;
  setSelection: (provider: string, model: string) => void;
  setTools: (tools: ToolCatalogItem[]) => void;
  setEnableTools: (enabled: boolean) => void;
  setLogs: (backend: string, logs: UserChatLogEntry[]) => void;
  setDrawerOpen: (open: boolean) => void;
  setError: (err: string | null) => void;
  startTurn: (userMsg: ChatMessageItem, assistantMsg: ChatMessageItem) => void;
  appendToken: (assistantId: string, delta: string) => void;
  upsertToolTrace: (assistantId: string, trace: ToolExecutionTrace) => void;
  finishTurn: (assistantId: string, provider?: string, model?: string) => void;
  resetConversation: () => void;
}

/** Zustand store managing Krutrim chat turns, model selection, MCP tool traces, and logs. */
export const useChatStore = create<ChatState>((set) => ({
  conversationId: "default",
  messages: [],
  catalog: null,
  selectedProvider: "krutrim",
  selectedModel: "gpt-oss-120b",
  tools: [],
  enableTools: true,
  logs: [],
  storageBackend: "memory_fallback",
  isStreaming: false,
  drawerOpen: false,
  error: null,
  setCatalog: (catalog) => set({ catalog, selectedProvider: catalog.default_provider, selectedModel: catalog.default_model }),
  setSelection: (selectedProvider, selectedModel) => set({ selectedProvider, selectedModel }),
  setTools: (tools) => set({ tools }),
  setEnableTools: (enableTools) => set({ enableTools }),
  setLogs: (storageBackend, logs) => set({ storageBackend, logs }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setError: (error) => set({ error, isStreaming: false }),
  startTurn: (userMsg, assistantMsg) =>
    set((s) => ({ messages: [...s.messages, userMsg, assistantMsg], isStreaming: true, error: null })),
  appendToken: (id, delta) =>
    set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, content: m.content + delta } : m)) })),
  upsertToolTrace: (id, trace) =>
    set((s) => ({
      messages: s.messages.map((m) => {
        if (m.id !== id) return m;
        const list = m.toolTraces ?? [];
        const has = list.some((t) => t.call_id === trace.call_id);
        return { ...m, toolTraces: has ? list.map((t) => (t.call_id === trace.call_id ? trace : t)) : [...list, trace] };
      }),
    })),
  finishTurn: (id, provider, model) =>
    set((s) => ({
      isStreaming: false,
      messages: s.messages.map((m) => (m.id === id ? { ...m, isStreaming: false, provider, model } : m)),
    })),
  resetConversation: () => set({ conversationId: `conv-${Date.now()}`, messages: [], error: null, isStreaming: false }),
}));
