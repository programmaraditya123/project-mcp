"use client";

import { useState } from "react";
import { CloseIcon } from "@/components/icons/ChatIcons";
import type { CreateMcpServerPayload, McpAuthType, McpServerItem, McpTransport } from "@/types/mcp.types";
import styles from "./McpServerModal.module.scss";

export interface McpServerModalProps {
  open: boolean;
  editing: McpServerItem | null;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (payload: CreateMcpServerPayload, editId?: string) => Promise<void>;
}

/** Modal for registering and authenticating a user's remote MCP server. */
export function McpServerModal({ open, editing, busy, error, onClose, onSave }: McpServerModalProps) {
  const [name, setName] = useState(editing?.name ?? "");
  const [serverUrl, setServerUrl] = useState(editing?.serverUrl ?? "");
  const [transport, setTransport] = useState<McpTransport>(editing?.transport ?? "streamable_http");
  const [authType, setAuthType] = useState<McpAuthType>(editing?.authType ?? "bearer");
  const [token, setToken] = useState("");
  const [apiHeader, setApiHeader] = useState("x-api-key");

  if (!open) return null;

  const loadSampleVideo = () => {
    const isLocal = typeof window !== "undefined" && window.location.hostname === "localhost";
    const base = isLocal ? "http://127.0.0.1:4000" : "https://project-mcp-fastify-50048929163.development.catalystappsail.in";
    setName("Video Sharing Platform MCP");
    setServerUrl(`${base}/api/v1/mcp/demo/video`);
    setTransport("streamable_http");
    setAuthType("bearer");
    setToken("demo-video-token");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const auth = authType === "bearer" && token ? { bearerToken: token }
      : authType === "api_key" && token ? { apiKeyHeader: apiHeader, apiKeyValue: token } : undefined;
    void onSave({ name, serverUrl, transport, authType, auth, enabled: true }, editing?.id);
  };

  return (
    <div className={styles.overlay} role="dialog" aria-label="Configure MCP Server">
      <form className={styles.modal} onSubmit={handleSubmit}>
        <div className={styles.header}>
          <span className={styles.title}>{editing ? "Update MCP Server" : "Add & Authenticate MCP Server"}</span>
          <button type="button" className={styles.cancelBtn} onClick={onClose} aria-label="Close"><CloseIcon size={15} /></button>
        </div>
        {!editing && <button type="button" className={styles.demoBtn} onClick={loadSampleVideo}>Load Sample Video Sharing MCP</button>}
        <label className={styles.field}>Server Name<input className={styles.input} required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Video Sharing MCP" /></label>
        <label className={styles.field}>MCP Server URL<input className={styles.input} required type="url" value={serverUrl} onChange={(e) => setServerUrl(e.target.value)} placeholder="https://your-mcp-server.com/mcp" /></label>
        <div className={styles.row}>
          <label className={styles.field}>Transport<select className={styles.select} value={transport} onChange={(e) => setTransport(e.target.value as McpTransport)}><option value="streamable_http">Streamable HTTP</option><option value="sse">SSE (Legacy)</option></select></label>
          <label className={styles.field}>Auth Type<select className={styles.select} value={authType} onChange={(e) => setAuthType(e.target.value as McpAuthType)}><option value="bearer">Bearer Token</option><option value="api_key">API Key Header</option><option value="none">No Auth</option></select></label>
        </div>
        {authType === "api_key" && <label className={styles.field}>Header Name<input className={styles.input} value={apiHeader} onChange={(e) => setApiHeader(e.target.value)} /></label>}
        {authType !== "none" && <label className={styles.field}>{editing ? "New Secret Token (leave blank to keep)" : "Bearer / API Token"}<input className={styles.input} type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste token to encrypt in Neon" /></label>}
        {error && <div className={styles.error}>{error}</div>}
        <div className={styles.actions}>
          <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
          <button type="submit" className={styles.saveBtn} disabled={busy}>{busy ? "Connecting..." : "Connect & Discover Tools"}</button>
        </div>
      </form>
    </div>
  );
}
