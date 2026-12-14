"use client";

import { CloseIcon } from "@/components/icons/ChatIcons";
import { PinIcon } from "@/components/icons/NavIcons";
import { formatConversationTime, groupConversationsByDate } from "@/lib/conversationList";
import type { ConversationRecord } from "@/types/chat.types";
import styles from "./WorkspaceSidebar.module.scss";

export interface SidebarChatsProps {
  conversations: ConversationRecord[];
  activeId: string;
  searchQuery: string;
  onSelect: (id: string) => void;
  onTogglePin: (id: string, nextPinned: boolean) => void;
  onDelete: (id: string) => void;
}

function ChatRow({
  item, active, onSelect, onTogglePin, onDelete,
}: {
  item: ConversationRecord; active: boolean;
  onSelect: () => void; onTogglePin: () => void; onDelete: () => void;
}) {
  return (
    <div className={`${styles.chatRow} ${active ? styles.chatRowActive : ""}`}>
      <button type="button" className={styles.chatSelectBtn} onClick={onSelect} title={`${item.title} (${formatConversationTime(item.updated_at)})`}>
        {item.pinned && <PinIcon size={12} className={styles.pinLeading} />}
        <span className={styles.chatTitle}>{item.title}</span>
        <span className={styles.chatTime}>{formatConversationTime(item.updated_at)}</span>
      </button>
      <div className={styles.rowActions}>
        <button type="button" className={`${styles.pinBtn} ${item.pinned ? styles.pinBtnVisible : ""}`} onClick={onTogglePin} aria-label={item.pinned ? "Unpin chat" : "Pin chat"} title={item.pinned ? "Unpin" : "Pin"}>
          <PinIcon size={12} />
        </button>
        <button type="button" className={styles.pinBtn} onClick={onDelete} aria-label="Delete chat" title="Delete chat">
          <CloseIcon size={12} />
        </button>
      </div>
    </div>
  );
}

/** Date/time grouped Pinned, Recent (Today), and Previous Chats list stored in Cassandra. */
export function SidebarChats({ conversations, activeId, searchQuery, onSelect, onTogglePin, onDelete }: SidebarChatsProps) {
  const sections = groupConversationsByDate(conversations, searchQuery);

  return (
    <div className={styles.chatLists}>
      {sections.length === 0 && (
        <div className={styles.section}>
          <span className={styles.sectionLabel}>Recent · Today</span>
          <p className={styles.emptyHint}>No stored conversations yet</p>
        </div>
      )}
      {sections.map((section) => (
        <div key={section.id} className={styles.section}>
          <span className={styles.sectionLabel}>{section.label}</span>
          {section.items.map((item) => (
            <ChatRow
              key={item.conversation_id}
              item={item}
              active={item.conversation_id === activeId}
              onSelect={() => onSelect(item.conversation_id)}
              onTogglePin={() => onTogglePin(item.conversation_id, !item.pinned)}
              onDelete={() => onDelete(item.conversation_id)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
