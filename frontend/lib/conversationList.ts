import type { ConversationRecord } from "@/types/chat.types";

export interface ConversationSection {
  id: string;
  label: string;
  items: ConversationRecord[];
}

function startOfLocalDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Format a conversation timestamp as clock time for today or short date for earlier days. */
export function formatConversationTime(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const dayDiff = Math.round((startOfLocalDay(now) - startOfLocalDay(date)) / 86_400_000);
  if (dayDiff === 0) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  if (dayDiff === 1) return "Yesterday";
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/** Group Cassandra conversations into Pinned, Recent (Today), Yesterday, Previous 7 Days, and Previous Chats. */
export function groupConversationsByDate(
  conversations: ConversationRecord[],
  searchQuery: string,
  now = new Date()
): ConversationSection[] {
  const q = searchQuery.trim().toLowerCase();
  const filtered = [...conversations]
    .filter((c) => !q || c.title.toLowerCase().includes(q) || c.last_message_preview.toLowerCase().includes(q))
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));

  const todayMs = startOfLocalDay(now);
  const pinned: ConversationRecord[] = [];
  const today: ConversationRecord[] = [];
  const yesterday: ConversationRecord[] = [];
  const week: ConversationRecord[] = [];
  const older: ConversationRecord[] = [];

  for (const conv of filtered) {
    if (conv.pinned) { pinned.push(conv); continue; }
    const d = new Date(conv.updated_at);
    const diffDays = Number.isNaN(d.getTime()) ? 999 : Math.round((todayMs - startOfLocalDay(d)) / 86_400_000);
    if (diffDays <= 0) today.push(conv);
    else if (diffDays === 1) yesterday.push(conv);
    else if (diffDays <= 7) week.push(conv);
    else older.push(conv);
  }

  return [
    { id: "pinned", label: "Pinned", items: pinned },
    { id: "recent-today", label: "Recent · Today", items: today },
    { id: "yesterday", label: "Yesterday", items: yesterday },
    { id: "prev-7-days", label: "Previous 7 Days", items: week },
    { id: "previous-chats", label: "Previous Chats", items: older },
  ].filter((sec) => sec.items.length > 0);
}
