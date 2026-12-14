import { describe, expect, it } from "vitest";
import { formatConversationTime, groupConversationsByDate } from "../../lib/conversationList";
import { buildLibraryItems, filterLibraryItems } from "../../lib/libraryItems";
import { useChatStore } from "../../stores/chatStore";
import { useUiStore } from "../../stores/uiStore";
import type { ConversationRecord } from "../../types/chat.types";

const NOW = new Date("2026-12-14T14:00:00");
const SAMPLE_CONVS: ConversationRecord[] = [
  {
    conversation_id: "c-pin", user_id: "u-1", title: "Pinned Plan", pinned: true, provider: "krutrim", model: "gpt-oss-120b",
    message_count: 2, last_message_preview: "Plan", created_at: "2026-12-10T10:00:00", updated_at: "2026-12-10T10:00:00",
  },
  {
    conversation_id: "c-today", user_id: "u-1", title: "Today Chat", pinned: false, provider: "krutrim", model: "gpt-oss-120b",
    message_count: 4, last_message_preview: "Hi", created_at: "2026-12-14T11:30:00", updated_at: "2026-12-14T11:30:00",
  },
  {
    conversation_id: "c-yest", user_id: "u-1", title: "Yesterday Chat", pinned: false, provider: "krutrim", model: "gpt-oss-120b",
    message_count: 2, last_message_preview: "Old", created_at: "2026-12-13T09:00:00", updated_at: "2026-12-13T09:00:00",
  },
  {
    conversation_id: "c-old", user_id: "u-1", title: "November Chat", pinned: false, provider: "krutrim", model: "gpt-oss-120b",
    message_count: 2, last_message_preview: "Prev", created_at: "2026-11-20T09:00:00", updated_at: "2026-11-20T09:00:00",
  },
];

describe("uiStore, date/time conversation grouping, and library items", () => {
  it("toggles light/dark theme and collapsed sidebar rail state", () => {
    useUiStore.setState({ theme: "light", sidebarOpen: true, searchQuery: "" });
    useUiStore.getState().toggleTheme();
    expect(useUiStore.getState().theme).toBe("dark");
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(false);
  });

  it("groups conversations by Pinned, Today, Yesterday, and Previous Chats", () => {
    const sections = groupConversationsByDate(SAMPLE_CONVS, "", NOW);
    expect(sections.map((s) => s.label)).toEqual(["Pinned", "Recent · Today", "Yesterday", "Previous Chats"]);
    expect(formatConversationTime("2026-12-13T09:00:00", NOW)).toBe("Yesterday");
    expect(formatConversationTime("2026-12-14T11:30:00", NOW)).toMatch(/11:30/);

    const filtered = groupConversationsByDate(SAMPLE_CONVS, "today", NOW);
    expect(filtered).toHaveLength(1);
    expect(filtered[0].items[0].conversation_id).toBe("c-today");
  });

  it("builds Library items from Cassandra conversations and updates chatStore cleanly", () => {
    const library = buildLibraryItems(SAMPLE_CONVS, [
      { name: "calculate_math", description: "Evaluate math", how_it_works: "AST", input_schema: {} },
    ]);
    expect(library).toHaveLength(5);
    expect(filterLibraryItems(library, "favorites", "")).toHaveLength(1);
    expect(filterLibraryItems(library, "all", "math")).toHaveLength(1);

    useChatStore.getState().setConversations("astra_db", SAMPLE_CONVS);
    useChatStore.getState().removeConversation("c-today");
    expect(useChatStore.getState().conversations).toHaveLength(3);
  });
});
