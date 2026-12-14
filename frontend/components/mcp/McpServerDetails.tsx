"use client";

import { useState } from "react";
import type { DiscoveredMcpTool, ExecuteMcpToolResponse, McpServerDetailsPayload, McpServerItem } from "@/types/mcp.types";
import styles from "./McpServersDrawer.module.scss";

export interface McpServerDetailsProps {
  details: McpServerDetailsPayload; busy: boolean;
  onBack: () => void; onEdit: (srv: McpServerItem) => void;
  onReconnect: (srv: McpServerItem) => Promise<void>; onDisconnect: (id: string) => Promise<void>;
  onRefreshTools: (id: string) => Promise<void>; onToggleTool: (toolId: string, enabled: boolean) => Promise<void>;
  onRunTestTool: (toolId: string, args: Record<string, unknown>) => Promise<ExecuteMcpToolResponse | null>;
  onRevokeAuth: (id: string) => Promise<void>;
}

/** Detailed MCP server inspector: connection status, tools, schemas, toggles & test runner. */
export function McpServerDetails({
  details: { server, tools }, busy, onBack, onEdit, onReconnect, onDisconnect, onRefreshTools, onToggleTool, onRunTestTool, onRevokeAuth,
}: McpServerDetailsProps) {
  const [testingTool, setTestingTool] = useState<DiscoveredMcpTool | null>(null);
  const [argsJson, setArgsJson] = useState("{}");
  const [testOutput, setTestOutput] = useState<string | null>(null);

  const runTest = async () => {
    if (!testingTool) return;
    try {
      const res = await onRunTestTool(testingTool.id, JSON.parse(argsJson || "{}") as Record<string, unknown>);
      if (res) setTestOutput(JSON.stringify(res, null, 2));
    } catch { setTestOutput("Invalid JSON arguments"); }
  };

  return (
    <div className={styles.body}>
      <button type="button" className={styles.smBtn} onClick={onBack}>← All Connected Servers</button>
      <div className={styles.card}>
        <div className={styles.topRow}><strong>{server.name}</strong><span className={styles.badge}>{server.connectionStatus}</span></div>
        {server.description && <p className={styles.url}>{server.description}</p>}
        <span className={styles.url}>{server.serverUrl}</span>
        <span className={styles.url}>{server.transportType} · {server.authSummary}{server.protocolVersion ? ` · v${server.protocolVersion}` : ""}</span>
        {server.lastConnectedAt && <span className={styles.url}>Last connected: {new Date(server.lastConnectedAt).toLocaleString()}</span>}
        {server.lastError && <span className={styles.err}>{server.lastError}</span>}
        <div className={styles.btnRow}>
          <button type="button" className={styles.smBtn} disabled={busy} onClick={() => void onRefreshTools(server.id)}>Refresh Tools</button>
          <button type="button" className={styles.smBtn} disabled={busy} onClick={() => void onReconnect(server)}>Reconnect</button>
          <button type="button" className={styles.smBtn} disabled={busy} onClick={() => void onDisconnect(server.id)}>Disconnect</button>
          <button type="button" className={styles.smBtn} onClick={() => onEdit(server)}>Update Auth</button>
          {server.authType !== "none" && <button type="button" className={styles.smBtn} onClick={() => void onRevokeAuth(server.id)}>Revoke Auth</button>}
        </div>
      </div>
      <div className={styles.card}>
        <strong>Discovered Tools ({tools.length})</strong>
        {tools.length === 0 && <span className={styles.url}>No tools discovered yet. Click Refresh Tools or Reconnect.</span>}
        {tools.map((tool) => (
          <div key={tool.id} className={styles.toolItem}>
            <div className={styles.topRow}>
              <label className={styles.toggleLabel}><input type="checkbox" checked={tool.is_enabled} onChange={(e) => void onToggleTool(tool.id, e.target.checked)} /><strong>{tool.tool_name}</strong></label>
              <button type="button" className={styles.smBtn} onClick={() => { setTestingTool(tool); setArgsJson("{}"); setTestOutput(null); }}>Test</button>
            </div>
            {tool.description && <span className={styles.url}>{tool.description}</span>}
            <details className={styles.url}><summary>Input Schema</summary><pre className={styles.schemaPre}>{JSON.stringify(tool.input_schema, null, 2)}</pre></details>
          </div>
        ))}
      </div>
      {testingTool && (
        <div className={styles.card}>
          <div className={styles.topRow}><strong>Test `{testingTool.tool_name}`</strong><button type="button" className={styles.smBtn} onClick={() => setTestingTool(null)}>Close</button></div>
          <textarea className={styles.jsonInput} rows={3} value={argsJson} onChange={(e) => setArgsJson(e.target.value)} />
          <button type="button" className={styles.addBtn} disabled={busy} onClick={() => void runTest()}>Execute Tool</button>
          {testOutput && <pre className={styles.schemaPre}>{testOutput}</pre>}
        </div>
      )}
    </div>
  );
}
