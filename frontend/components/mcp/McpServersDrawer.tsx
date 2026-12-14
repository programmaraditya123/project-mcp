"use client";

import { CloseIcon, ToolWrenchIcon } from "@/components/icons/ChatIcons";
import type { McpServerItem } from "@/types/mcp.types";
import styles from "./McpServersDrawer.module.scss";

export interface McpServersDrawerProps {
  open: boolean;
  servers: McpServerItem[];
  busy: boolean;
  onClose: () => void;
  onOpenAdd: () => void;
  onEdit: (server: McpServerItem) => void;
  onToggle: (server: McpServerItem) => Promise<void>;
  onDiscover: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onTryToolInChat: (prompt: string) => void;
}

/** Drawer managing user-owned authenticated MCP servers and discovered tools. */
export function McpServersDrawer({
  open, servers, busy, onClose, onOpenAdd, onEdit, onToggle, onDiscover, onDelete, onTryToolInChat,
}: McpServersDrawerProps) {
  if (!open) return null;

  return (
    <div className={styles.overlay} role="dialog" aria-label="MCP Servers">
      <div className={styles.drawer}>
        <div className={styles.header}>
          <span className={styles.titleRow}><ToolWrenchIcon size={17} /><span>Connected MCP Servers</span></span>
          <button type="button" className={styles.smBtn} onClick={onClose} aria-label="Close"><CloseIcon size={15} /></button>
        </div>
        <div className={styles.subbar}>
          <span>{servers.length} server(s)</span>
          <button type="button" className={styles.addBtn} onClick={onOpenAdd}>+ Add MCP Server</button>
        </div>
        <div className={styles.body}>
          {servers.length === 0 && (
            <p className={styles.url}>Add any authenticated remote MCP server (or load the sample Video Platform MCP) so the AI model can call its tools.</p>
          )}
          {servers.map((srv) => (
            <div key={srv.id} className={styles.card}>
              <div className={styles.topRow}>
                <strong>{srv.name}</strong>
                <button type="button" className={styles.smBtn} onClick={() => void onToggle(srv)}>
                  {srv.enabled ? "Enabled" : "Paused"}
                </button>
              </div>
              <span className={styles.url}>{srv.serverUrl}</span>
              <span className={styles.url}>{srv.transport} · {srv.authSummary}</span>
              {srv.lastError && <span className={styles.err}>Error: {srv.lastError}</span>}
              <div className={styles.btnRow}>
                <button type="button" className={styles.smBtn} disabled={busy} onClick={() => void onDiscover(srv.id)}>Discover Tools</button>
                <button type="button" className={styles.smBtn} onClick={() => onEdit(srv)}>Update Auth</button>
                <button type="button" className={styles.smBtn} onClick={() => void onDelete(srv.id)}>Delete</button>
              </div>
              {srv.discoveredTools.length > 0 && (
                <div className={styles.btnRow}>
                  {srv.discoveredTools.map((tool) => (
                    <button
                      key={tool.name}
                      type="button"
                      className={styles.toolChip}
                      title={tool.description}
                      onClick={() => onTryToolInChat(`Use the "${tool.name}" tool from "${srv.name}".`)}
                    >
                      {tool.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
