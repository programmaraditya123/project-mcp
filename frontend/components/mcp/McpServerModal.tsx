"use client";

import { useState } from "react";
import { CloseIcon } from "@/components/icons/ChatIcons";
import { McpAuthFields } from "@/components/mcp/McpAuthFields";
import { buildMcpCredentialsPayload, DEFAULT_AUTH_STATE, type AuthFormState } from "@/components/mcp/mcpFormUtils";
import type { McpPluginPreset } from "@/components/plugins/pluginCatalogData";
import type { AuthDiscoveryResult, CreateMcpServerPayload, McpAuthType, McpServerItem, McpTransport } from "@/types/mcp.types";
import styles from "./McpServerModal.module.scss";

export interface McpServerModalProps {
  open: boolean; editing: McpServerItem | null; preset?: McpPluginPreset | null; busy: boolean; error: string | null; discovery: AuthDiscoveryResult | null;
  onClose: () => void; onDiscover: (url: string) => Promise<AuthDiscoveryResult | null>; onSave: (payload: CreateMcpServerPayload, editId?: string) => Promise<void>;
}

/** Modal for adding/editing universal MCP servers with auto auth discovery and OAuth 2.1. */
export function McpServerModal({ open, editing, preset = null, busy, error, discovery, onClose, onDiscover, onSave }: McpServerModalProps) {
  const [name, setName] = useState(editing?.name ?? preset?.name ?? "");
  const [description, setDescription] = useState(editing?.description ?? preset?.description ?? "");
  const [serverUrl, setServerUrl] = useState(editing?.serverUrl ?? preset?.serverUrl ?? "");
  const [transportType, setTransport] = useState<McpTransport>(editing?.transportType ?? preset?.transportType ?? "streamable_http");
  const [authType, setAuthType] = useState<McpAuthType>(editing?.authType ?? preset?.authType ?? "none");
  const [authState, setAuthState] = useState<AuthFormState>(() =>
    preset?.demoToken ? { ...DEFAULT_AUTH_STATE, apiKey: preset.demoToken } : DEFAULT_AUTH_STATE
  );
  const [localErr, setLocalErr] = useState<string | null>(null);
  if (!open) return null;

  const runDiscover = async () => {
    setLocalErr(null);
    const res = await onDiscover(serverUrl);
    if (res?.suggestedAuthTypes?.[0]) setAuthType(res.suggestedAuthTypes[0]);
  };

  const loadSampleVideo = () => {
    const base = typeof window !== "undefined" && window.location.hostname === "localhost" ? "http://127.0.0.1:4000" : "https://project-mcp-fastify-50048929163.development.catalystappsail.in";
    setName("Video Sharing Platform MCP"); setDescription("Sample video catalog, tagging, and metadata MCP");
    setServerUrl(`${base}/api/mcp/demo/video`); setTransport("streamable_http"); setAuthType("api_key");
    setAuthState((prev) => ({ ...prev, headerName: "Authorization", headerPrefix: "Bearer", apiKey: "demo-video-token" }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault(); setLocalErr(null);
    try {
      const credentials = buildMcpCredentialsPayload(authType, authState);
      void onSave({ name, description: description || undefined, serverUrl, transportType, authType, credentials, autoConnect: true }, editing?.id);
    } catch { setLocalErr("Custom headers must be valid JSON object."); }
  };

  return (
    <div className={styles.overlay} role="dialog" aria-label="Configure MCP Server">
      <form className={styles.modal} onSubmit={handleSubmit}>
        <div className={styles.header}>
          <span className={styles.title}>{editing ? "Update MCP Server" : "Add Universal MCP Server"}</span>
          <button type="button" className={styles.cancelBtn} onClick={onClose} aria-label="Close"><CloseIcon size={15} /></button>
        </div>
        {!editing && <button type="button" className={styles.demoBtn} onClick={loadSampleVideo}>Load Sample Video Sharing MCP</button>}
        <label className={styles.field}>Server Name<input className={styles.input} required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. GitHub MCP" /></label>
        <div className={styles.urlRow}>
          <label className={styles.field}>MCP Server URL<input className={styles.input} required type="url" value={serverUrl} onChange={(e) => setServerUrl(e.target.value)} placeholder="https://your-mcp-server.com/mcp" /></label>
          <button type="button" className={styles.detectBtn} disabled={!serverUrl || busy} onClick={() => void runDiscover()}>Auto-Detect</button>
        </div>
        {discovery && <p className={styles.hint}>{discovery.message}{discovery.oauth ? ` (DCR: ${discovery.oauth.supportsDcr ? "Yes" : "No"})` : ""}</p>}
        <label className={styles.field}>Description (optional)<input className={styles.input} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short summary of server capabilities" /></label>
        <div className={styles.row}>
          <label className={styles.field}>Transport<select className={styles.select} value={transportType} onChange={(e) => setTransport(e.target.value as McpTransport)}><option value="streamable_http">Streamable HTTP</option><option value="sse">Legacy HTTP+SSE</option></select></label>
          <label className={styles.field}>Authentication<select className={styles.select} value={authType} onChange={(e) => setAuthType(e.target.value as McpAuthType)}><option value="none">No Authentication</option><option value="oauth2_1">OAuth 2.1 (PKCE)</option><option value="api_key">API Key</option><option value="jwt_bearer">JWT (User Token)</option><option value="jwt_sign">JWT (Signed Credentials)</option><option value="basic">Basic Auth</option><option value="custom_headers">Custom Headers</option></select></label>
        </div>
        <McpAuthFields authType={authType} editing={Boolean(editing)} state={authState} onChange={(p) => setAuthState((prev) => ({ ...prev, ...p }))} />
        {(localErr || error) && <div className={styles.error}>{localErr || error}</div>}
        <div className={styles.actions}>
          <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
          <button type="submit" className={styles.saveBtn} disabled={busy}>{busy ? "Connecting..." : authType === "oauth2_1" ? "Connect Account (OAuth)" : "Save & Connect"}</button>
        </div>
      </form>
    </div>
  );
}
