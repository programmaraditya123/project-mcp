"use client";

import { CloseIcon, DatabaseIcon } from "@/components/icons/ChatIcons";
import type { ToolCatalogItem, UserChatLogEntry } from "@/types/chat.types";
import styles from "./ActivityLogDrawer.module.scss";

export interface ActivityLogDrawerProps {
  open: boolean;
  storageBackend: string;
  logs: UserChatLogEntry[];
  tools: ToolCatalogItem[];
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

/** Drawer displaying per-user Cassandra Q&A logs, tools used, and how each works. */
export function ActivityLogDrawer({
  open,
  storageBackend,
  logs,
  tools,
  onClose,
  onRefresh,
}: ActivityLogDrawerProps) {
  if (!open) return null;

  return (
    <div className={styles.overlay} role="dialog" aria-label="Cassandra Activity Logs">
      <div className={styles.drawer}>
        <div className={styles.header}>
          <span className={styles.titleRow}>
            <DatabaseIcon size={17} />
            <span>User Chat &amp; Tool Logs</span>
          </span>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close logs">
            <CloseIcon size={16} />
          </button>
        </div>
        <div className={styles.subbar}>
          <span>Backend: {storageBackend}</span>
          <button type="button" className={styles.refreshBtn} onClick={() => void onRefresh()}>
            Refresh
          </button>
        </div>
        <div className={styles.body}>
          <span className={styles.sectionTitle}>Recent Q&amp;A + Tools ({logs.length})</span>
          {logs.length === 0 && <p className={styles.empty}>No recorded turns yet for this user.</p>}
          {logs.map((entry) => (
            <div key={entry.log_id} className={styles.logCard}>
              <div className={styles.metaRow}>
                <span>{entry.model}</span>
                <span>{new Date(entry.created_at).toLocaleTimeString()}</span>
              </div>
              <div><strong>Q:</strong> {entry.question}</div>
              <div><strong>A:</strong> {entry.answer.slice(0, 240)}{entry.answer.length > 240 ? "..." : ""}</div>
              {entry.tools_used.length > 0 && (
                <div className={styles.toolList}>
                  {entry.tools_used.map((tool) => (
                    <div key={tool.call_id}>
                      <strong>{tool.name}</strong> ({tool.status}, {tool.latency_ms ?? 0}ms): {tool.how_it_works}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          <span className={styles.sectionTitle}>Available MCP Tools ({tools.length})</span>
          {tools.map((tool) => (
            <div key={tool.name} className={styles.logCard}>
              <strong>{tool.name}</strong>
              <div>{tool.description}</div>
              <div className={styles.toolList}>How it works: {tool.how_it_works}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
