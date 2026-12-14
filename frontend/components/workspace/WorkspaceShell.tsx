"use client";

import { ActivityLogDrawer } from "@/components/chat/ActivityLogDrawer";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ChatMessageList } from "@/components/chat/ChatMessageList";
import { McpServerModal } from "@/components/mcp/McpServerModal";
import { McpServersDrawer } from "@/components/mcp/McpServersDrawer";
import { WorkspaceSidebar } from "@/components/workspace/WorkspaceSidebar";
import { useChat } from "@/hooks/useChat";
import { useMcpServers } from "@/hooks/useMcpServers";
import type { PublicUser } from "@/types/auth.types";
import type { McpServerItem } from "@/types/mcp.types";
import styles from "./WorkspaceShell.module.scss";

export interface WorkspaceShellProps { user: PublicUser; onLogout: () => Promise<void>; }

/** Gemini/Claude/ChatGPT workspace integrating Krutrim chat, Universal MCP, and Cassandra logs. */
export function WorkspaceShell({ user, onLogout }: WorkspaceShellProps) {
  const chat = useChat();
  const mcp = useMcpServers();

  const handleReconnect = async (srv: McpServerItem) => {
    if (srv.authType === "oauth2_1" && (!srv.hasCredentials || srv.connectionStatus === "REAUTHORIZATION_REQUIRED" || srv.connectionStatus === "AUTHENTICATION_FAILED")) {
      await mcp.launchOAuth(srv.id);
      return;
    }
    await mcp.connect(srv.id);
  };

  return (
    <div className={styles.shell}>
      <WorkspaceSidebar
        user={user} selectedProvider={chat.selectedProvider} selectedModel={chat.selectedModel}
        models={chat.catalog?.models ?? []} configured={chat.catalog?.configured ?? false}
        logsCount={chat.logs.length} serversCount={mcp.servers.length}
        onNewChat={chat.resetConversation} onOpenMcp={() => mcp.setDrawerOpen(true)}
        onOpenLogs={() => chat.setDrawerOpen(true)} onSelectModel={chat.switchModel} onLogout={onLogout}
      />
      <main className={styles.main}>
        <ChatMessageList username={user.username ?? user.displayName} activeModel={chat.selectedModel} messages={chat.messages} onPromptSelect={(p) => void chat.sendMessage(p)} />
        <ChatComposer isStreaming={chat.isStreaming} enableTools={chat.enableTools} toolsCount={chat.tools.length} activeModel={chat.selectedModel} error={chat.error} onToggleTools={chat.setEnableTools} onSend={chat.sendMessage} onStop={chat.stopStreaming} />
      </main>
      <ActivityLogDrawer open={chat.drawerOpen} storageBackend={chat.storageBackend} logs={chat.logs} tools={chat.tools} onClose={() => chat.setDrawerOpen(false)} onRefresh={chat.refreshLogs} />
      <McpServersDrawer
        open={mcp.drawerOpen} servers={mcp.servers} details={mcp.details} busy={mcp.busy} error={mcp.error}
        onClose={() => mcp.setDrawerOpen(false)} onBackToList={() => mcp.setDetails(null)}
        onOpenAdd={() => { mcp.setEditing(null); mcp.setDiscovery(null); mcp.setError(null); mcp.setModalOpen(true); }}
        onEdit={(srv) => { mcp.setEditing(srv); mcp.setDiscovery(null); mcp.setError(null); mcp.setModalOpen(true); }}
        onManage={mcp.openDetails} onConnect={mcp.connect} onReconnect={handleReconnect} onDisconnect={mcp.disconnect}
        onRefreshTools={mcp.refreshTools} onToggleTool={mcp.toggleTool} onRunTestTool={mcp.runTestTool}
        onRevokeAuth={mcp.revokeAuth} onDelete={mcp.removeServer}
      />
      <McpServerModal
        key={mcp.editing?.id ?? (mcp.modalOpen ? "new" : "closed")}
        open={mcp.modalOpen} editing={mcp.editing} busy={mcp.busy} error={mcp.error} discovery={mcp.discovery}
        onClose={() => { mcp.setModalOpen(false); mcp.setEditing(null); }}
        onDiscover={mcp.discoverUrl} onSave={mcp.saveServer}
      />
    </div>
  );
}
