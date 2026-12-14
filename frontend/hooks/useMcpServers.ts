"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchToolsCatalog } from "@/services/chatService";
import {
  connectMcpServer, createMcpServer, deleteMcpAuth, deleteMcpServer, disconnectMcpServer,
  discoverMcpAuth, executeMcpToolById, fetchMcpServerDetails, fetchMcpServers, refreshMcpTools,
  startMcpOAuth, toggleMcpTool, updateMcpServer,
} from "@/services/mcpService";
import { useChatStore } from "@/stores/chatStore";
import type { AuthDiscoveryResult, CreateMcpServerPayload, McpServerDetailsPayload, McpServerItem } from "@/types/mcp.types";

/** Manage user MCP connections, discovery, OAuth 2.1 redirects, and per-tool toggles. */
export function useMcpServers() {
  const [servers, setServers] = useState<McpServerItem[]>([]);
  const [details, setDetails] = useState<McpServerDetailsPayload | null>(null);
  const [discovery, setDiscovery] = useState<AuthDiscoveryResult | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<McpServerItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setChatTools = useChatStore((s) => s.setTools);
  const detailsIdRef = useRef<string | undefined>(undefined);
  useEffect(() => { detailsIdRef.current = details?.server.id; }, [details?.server.id]);

  const reload = useCallback(async (openId?: string) => {
    try {
      const [list, tools] = await Promise.all([fetchMcpServers(), fetchToolsCatalog()]);
      setServers(list); setChatTools(tools);
      const tid = openId ?? detailsIdRef.current;
      if (tid && list.some((s) => s.id === tid)) setDetails(await fetchMcpServerDetails(tid));
    } catch { /* wait for session */ }
  }, [setChatTools]);

  useEffect(() => {
    void Promise.all([fetchMcpServers(), fetchToolsCatalog()]).then(([list, tools]) => {
      setServers(list); setChatTools(tools);
      if (typeof window === "undefined") return;
      const qp = new URLSearchParams(window.location.search), oauth = qp.get("mcpOAuth");
      if (oauth === "error") setError(qp.get("reason") || "OAuth failed");
      if (oauth) { setDrawerOpen(true); window.history.replaceState({}, "", window.location.pathname); }
    }).catch(() => undefined);
  }, [setChatTools]);

  const run = useCallback(async <T>(fn: () => Promise<T>, fallback: string): Promise<T | null> => {
    setBusy(true); setError(null);
    try { return await fn(); } catch (err) { setError(err instanceof Error ? err.message : fallback); return null; } finally { setBusy(false); }
  }, []);

  const launchOAuth = useCallback(async (id: string, scope?: string) => {
    const res = await run(() => startMcpOAuth(id, scope), "Failed to start OAuth flow");
    if (!res) return;
    if (res.alreadyAuthorized) { await connectMcpServer(id); await reload(id); return; }
    if (res.authorizationUrl && typeof window !== "undefined") window.location.assign(res.authorizationUrl);
  }, [reload, run]);

  const saveServer = useCallback(async (payload: CreateMcpServerPayload, editId?: string) => {
    const saved = await run(async () => {
      if (editId) { const srv = await updateMcpServer(editId, payload); if (payload.authType !== "oauth2_1") await connectMcpServer(editId).catch(() => undefined); return srv; }
      return (await createMcpServer(payload)).server;
    }, "Failed to save MCP server");
    if (!saved) return;
    await reload(); setModalOpen(false); setEditing(null);
    if (payload.authType === "oauth2_1") await launchOAuth(saved.id, payload.credentials?.oauthScope);
  }, [launchOAuth, reload, run]);

  return {
    servers, details, setDetails, discovery, setDiscovery, drawerOpen, setDrawerOpen, modalOpen, setModalOpen, editing, setEditing, busy, error, setError, reload, saveServer, launchOAuth,
    discoverUrl: (url: string) => run(async () => { const d = await discoverMcpAuth(url); setDiscovery(d); return d; }, "Auth discovery failed"),
    openDetails: (id: string) => run(async () => setDetails(await fetchMcpServerDetails(id)), "Failed to load details"),
    connect: (id: string) => run(async () => { await connectMcpServer(id); await reload(id); }, "Connection failed"),
    disconnect: (id: string) => run(async () => { await disconnectMcpServer(id); await reload(id); }, "Disconnect failed"),
    refreshTools: (id: string) => run(async () => { await refreshMcpTools(id); await reload(id); }, "Tool refresh failed"),
    toggleTool: (toolId: string, on: boolean) => run(async () => { await toggleMcpTool(toolId, on); await reload(); }, "Toggle failed"),
    runTestTool: (toolId: string, args: Record<string, unknown>) => run(() => executeMcpToolById(toolId, args), "Execution failed"),
    revokeAuth: (id: string) => run(async () => { await deleteMcpAuth(id); await reload(id); }, "Failed to clear credentials"),
    removeServer: (id: string) => run(async () => { await deleteMcpServer(id); if (details?.server.id === id) setDetails(null); await reload(); }, "Delete failed"),
  };
}
