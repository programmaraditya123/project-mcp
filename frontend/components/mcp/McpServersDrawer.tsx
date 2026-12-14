"use client";

import { CloseIcon, ToolWrenchIcon } from "@/components/icons/ChatIcons";
import { McpServerDetails } from "@/components/mcp/McpServerDetails";
import type { ExecuteMcpToolResponse, McpServerDetailsPayload, McpServerItem } from "@/types/mcp.types";
import styles from "./McpServersDrawer.module.scss";

export interface McpServersDrawerProps {
  open: boolean; servers: McpServerItem[]; details: McpServerDetailsPayload | null; busy: boolean; error: string | null;
  onClose: () => void; onBackToList: () => void; onOpenAdd: () => void; onEdit: (srv: McpServerItem) => void;
  onManage: (id: string) => Promise<unknown>; onConnect: (id: string) => Promise<unknown>;
  onReconnect: (srv: McpServerItem) => Promise<void>; onDisconnect: (id: string) => Promise<unknown>;
  onRefreshTools: (id: string) => Promise<unknown>; onToggleTool: (toolId: string, enabled: boolean) => Promise<unknown>;
  onRunTestTool: (toolId: string, args: Record<string, unknown>) => Promise<ExecuteMcpToolResponse | null>;
  onRevokeAuth: (id: string) => Promise<unknown>; onDelete: (id: string) => Promise<unknown>;
}

/** ChatGPT-style Connections Dashboard and per-server MCP management drawer. */
export function McpServersDrawer(p: McpServersDrawerProps) {
  if (!p.open) return null;

  return (
    <div className={styles.overlay} role="dialog" aria-label="MCP Connections">
      <div className={styles.drawer}>
        <div className={styles.header}>
          <span className={styles.titleRow}><ToolWrenchIcon size={17} /><span>MCP Connections</span></span>
          <button type="button" className={styles.smBtn} onClick={p.onClose} aria-label="Close"><CloseIcon size={15} /></button>
        </div>
        {p.error && <div className={styles.errBanner}>{p.error}</div>}
        {p.details ? (
          <McpServerDetails
            details={p.details} busy={p.busy} onBack={p.onBackToList} onEdit={p.onEdit} onReconnect={p.onReconnect}
            onDisconnect={async (id) => { await p.onDisconnect(id); }} onRefreshTools={async (id) => { await p.onRefreshTools(id); }}
            onToggleTool={async (id, on) => { await p.onToggleTool(id, on); }} onRunTestTool={p.onRunTestTool} onRevokeAuth={async (id) => { await p.onRevokeAuth(id); }}
          />
        ) : (
          <>
            <div className={styles.subbar}><span>{p.servers.length} connected server(s)</span><button type="button" className={styles.addBtn} onClick={p.onOpenAdd}>+ Add MCP Server</button></div>
            <div className={styles.body}>
              {p.servers.length === 0 && <p className={styles.url}>Connect any remote MCP server using OAuth 2.1, API keys, JWT, Basic auth, custom headers, or public endpoints.</p>}
              {p.servers.map((srv) => {
                const needsReauth = ["REAUTHORIZATION_REQUIRED", "TOKEN_EXPIRED", "AUTHENTICATION_FAILED"].includes(srv.connectionStatus);
                return (
                  <div key={srv.id} className={styles.card}>
                    <div className={styles.topRow}><strong>{srv.name}</strong><span className={styles.badge}>{srv.connectionStatus}</span></div>
                    {srv.description && <span className={styles.url}>{srv.description}</span>}
                    <span className={styles.url}>{srv.authSummary} · {srv.toolCount} enabled tool(s)</span>
                    {srv.lastConnectedAt && <span className={styles.url}>Connected {new Date(srv.lastConnectedAt).toLocaleString()}</span>}
                    {srv.lastError && <span className={styles.err}>{srv.lastError}</span>}
                    <div className={styles.btnRow}>
                      <button type="button" className={styles.smBtn} disabled={p.busy} onClick={() => void p.onManage(srv.id)}>Manage</button>
                      {needsReauth || (srv.authType === "oauth2_1" && !srv.hasCredentials) ? (
                        <button type="button" className={styles.addBtn} disabled={p.busy} onClick={() => void p.onReconnect(srv)}>Reconnect</button>
                      ) : srv.connectionStatus === "DISCONNECTED" ? (
                        <button type="button" className={styles.smBtn} disabled={p.busy} onClick={() => void p.onConnect(srv.id)}>Connect</button>
                      ) : (
                        <button type="button" className={styles.smBtn} disabled={p.busy} onClick={() => void p.onDisconnect(srv.id)}>Disconnect</button>
                      )}
                      <button type="button" className={styles.smBtn} disabled={p.busy} onClick={() => void p.onDelete(srv.id)}>Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
