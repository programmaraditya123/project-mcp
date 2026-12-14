import type { ConversationRecord, ToolCatalogItem } from "@/types/chat.types";

export type LibraryTab = "suggested" | "favorites" | "folders" | "images" | "all";

export interface LibraryCardItem {
  id: string;
  title: string;
  subtitle: string;
  kind: "doc" | "pdf" | "mcp";
  favorite: boolean;
  folder: string;
  conversationId?: string;
}

/** Builds Library cards from Cassandra-persisted conversations and registered MCP tools. */
export function buildLibraryItems(
  conversations: ConversationRecord[],
  tools: ToolCatalogItem[]
): LibraryCardItem[] {
  const sorted = [...conversations].sort(
    (a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at)
  );
  const chatCards: LibraryCardItem[] = sorted.map((conv, idx) => ({
    id: `conv-${conv.conversation_id}`,
    title: conv.title,
    subtitle: `${conv.message_count} message(s)`,
    kind: idx % 2 === 0 ? "doc" : "pdf",
    favorite: conv.pinned,
    folder: conv.pinned ? "Pinned" : "Conversations",
    conversationId: conv.conversation_id,
  }));

  const toolCards: LibraryCardItem[] = tools.map((tool) => ({
    id: `tool-${tool.name}`,
    title: tool.name,
    subtitle: tool.description,
    kind: "mcp",
    favorite: false,
    folder: "MCP Tools",
  }));

  return [...chatCards, ...toolCards];
}

/** Filters Library cards by active tab and search query. */
export function filterLibraryItems(items: LibraryCardItem[], tab: LibraryTab, query: string): LibraryCardItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (q && !item.title.toLowerCase().includes(q) && !item.subtitle.toLowerCase().includes(q)) return false;
    if (tab === "favorites") return item.favorite;
    if (tab === "folders") return item.kind === "mcp" || item.favorite;
    if (tab === "images") return false;
    return true;
  });
}
