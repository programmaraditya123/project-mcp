"use client";

import { McpServerModal } from "@/components/mcp/McpServerModal";
import { McpServersDrawer } from "@/components/mcp/McpServersDrawer";
import type { McpPluginPreset } from "@/components/plugins/pluginCatalogData";
import type { useMcpServers } from "@/hooks/useMcpServers";
import type { McpServerItem } from "@/types/mcp.types";

export interface WorkspaceDrawersProps {
  mcp: ReturnType<typeof useMcpServers>;
  preset?: McpPluginPreset | null;
}

/** Renders slide-over MCP Connections drawer and Add/Edit Server modal. */
export function WorkspaceDrawers({ mcp, preset = null }: WorkspaceDrawersProps) {
  const handleReconnect = async (srv: McpServerItem) => {
    const needsOAuth =
      srv.authType === "oauth2_1" &&
      (!srv.hasCredentials || srv.connectionStatus === "REAUTHORIZATION_REQUIRED" || srv.connectionStatus === "AUTHENTICATION_FAILED");
    if (needsOAuth) {
      await mcp.launchOAuth(srv.id);
      return;
    }
    await mcp.connect(srv.id);
  };

  return (
    <>
      <McpServersDrawer
        open={mcp.drawerOpen}
        servers={mcp.servers}
        details={mcp.details}
        busy={mcp.busy}
        error={mcp.error}
        onClose={() => mcp.setDrawerOpen(false)}
        onBackToList={() => mcp.setDetails(null)}
        onOpenAdd={() => { mcp.setEditing(null); mcp.setDiscovery(null); mcp.setError(null); mcp.setModalOpen(true); }}
        onEdit={(srv) => { mcp.setEditing(srv); mcp.setDiscovery(null); mcp.setError(null); mcp.setModalOpen(true); }}
        onManage={mcp.openDetails}
        onConnect={mcp.connect}
        onReconnect={handleReconnect}
        onDisconnect={mcp.disconnect}
        onRefreshTools={mcp.refreshTools}
        onToggleTool={mcp.toggleTool}
        onRunTestTool={mcp.runTestTool}
        onRevokeAuth={mcp.revokeAuth}
        onDelete={mcp.removeServer}
      />
      <McpServerModal
        key={mcp.editing?.id ?? preset?.id ?? (mcp.modalOpen ? "new" : "closed")}
        open={mcp.modalOpen}
        editing={mcp.editing}
        preset={preset}
        busy={mcp.busy}
        error={mcp.error}
        discovery={mcp.discovery}
        onClose={() => { mcp.setModalOpen(false); mcp.setEditing(null); }}
        onDiscover={mcp.discoverUrl}
        onSave={mcp.saveServer}
      />
    </>
  );
}
