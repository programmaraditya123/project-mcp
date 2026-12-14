"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchToolsCatalog } from "@/services/chatService";
import {
  createMcpServer,
  deleteMcpServer,
  discoverMcpServer,
  fetchMcpServers,
  updateMcpServer,
} from "@/services/mcpService";
import { useChatStore } from "@/stores/chatStore";
import type { CreateMcpServerPayload, McpServerItem } from "@/types/mcp.types";

/** Manage user MCP server registrations, authentication updates, and tool discovery. */
export function useMcpServers() {
  const [servers, setServers] = useState<McpServerItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<McpServerItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setChatTools = useChatStore((s) => s.setTools);

  const reload = useCallback(async () => {
    try {
      const [list, tools] = await Promise.all([fetchMcpServers(), fetchToolsCatalog()]);
      setServers(list);
      setChatTools(tools);
    } catch { /* wait for session */ }
  }, [setChatTools]);

  useEffect(() => {
    void Promise.all([fetchMcpServers(), fetchToolsCatalog()])
      .then(([list, tools]) => { setServers(list); setChatTools(tools); })
      .catch(() => undefined);
  }, [setChatTools]);

  const saveServer = useCallback(async (payload: CreateMcpServerPayload, editId?: string) => {
    setBusy(true);
    setError(null);
    try {
      if (editId) await updateMcpServer(editId, payload);
      else await createMcpServer(payload);
      await reload();
      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save MCP server");
    } finally {
      setBusy(false);
    }
  }, [reload]);

  const toggleEnabled = useCallback(async (srv: McpServerItem) => {
    await updateMcpServer(srv.id, { enabled: !srv.enabled });
    await reload();
  }, [reload]);

  const rediscover = useCallback(async (id: string) => {
    setBusy(true);
    try { await discoverMcpServer(id); await reload(); } finally { setBusy(false); }
  }, [reload]);

  const removeServer = useCallback(async (id: string) => {
    await deleteMcpServer(id);
    await reload();
  }, [reload]);

  return {
    servers, drawerOpen, setDrawerOpen, modalOpen, setModalOpen, editing, setEditing,
    busy, error, setError, reload, saveServer, toggleEnabled, rediscover, removeServer,
  };
}
