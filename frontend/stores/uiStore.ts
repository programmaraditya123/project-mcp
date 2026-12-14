"use client";

import { create } from "zustand";

export type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "project_mcp_theme";
const PINNED_STORAGE_KEY = "project_mcp_pinned_chats";

function readStoredPinned(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PINNED_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export interface UiState {
  theme: ThemeMode;
  sidebarOpen: boolean;
  searchQuery: string;
  pinnedIds: string[];
  hydrateUi: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setSearchQuery: (query: string) => void;
  togglePin: (conversationId: string) => void;
}

/** Zustand store managing light/dark theme, collapsible sidebar, and pinned conversations. */
export const useUiStore = create<UiState>((set, get) => ({
  theme: "light",
  sidebarOpen: true,
  searchQuery: "",
  pinnedIds: [],
  hydrateUi: () => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    const preferred: ThemeMode =
      saved === "light" || saved === "dark"
        ? saved
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    document.documentElement.setAttribute("data-theme", preferred);
    set({ theme: preferred, pinnedIds: readStoredPinned() });
  },
  setTheme: (theme) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      document.documentElement.setAttribute("data-theme", theme);
    }
    set({ theme });
  },
  toggleTheme: () => {
    const next: ThemeMode = get().theme === "light" ? "dark" : "light";
    get().setTheme(next);
  },
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  togglePin: (conversationId) =>
    set((s) => {
      const exists = s.pinnedIds.includes(conversationId);
      const next = exists
        ? s.pinnedIds.filter((id) => id !== conversationId)
        : [conversationId, ...s.pinnedIds];
      if (typeof window !== "undefined") {
        window.localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next));
      }
      return { pinnedIds: next };
    }),
}));
