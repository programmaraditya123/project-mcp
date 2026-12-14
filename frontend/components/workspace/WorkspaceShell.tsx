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
import styles from "./WorkspaceShell.module.scss";

export interface WorkspaceShellProps {
  user: PublicUser;
  onLogout: () => Promise<void>;
}

/** Gemini/Claude/ChatGPT workspace integrating Krutrim chat, MCP servers, and Cassandra logs. */
export function WorkspaceShell({ user, onLogout }: WorkspaceShellProps) {
  const chat = useChat();
  const mcp = useMcpServers();

  return (
    <div className={styles.shell}>
      <WorkspaceSidebar
        user={user}
        selectedProvider={chat.selectedProvider}
        selectedModel={chat.selectedModel}
        models={chat.catalog?.models ?? []}
        configured={chat.catalog?.configured ?? false}
        logsCount={chat.logs.length}
        serversCount={mcp.servers.length}
        onNewChat={chat.resetConversation}
        onOpenMcp={() => mcp.setDrawerOpen(true)}
        onOpenLogs={() => chat.setDrawerOpen(true)}
        onSelectModel={chat.switchModel}
        onLogout={onLogout}
      />
      <main className={styles.main}>
        <ChatMessageList username={user.username ?? user.displayName} activeModel={chat.selectedModel} messages={chat.messages} onPromptSelect={(p) => void chat.sendMessage(p)} />
        <ChatComposer isStreaming={chat.isStreaming} enableTools={chat.enableTools} activeModel={chat.selectedModel} error={chat.error} onToggleTools={chat.setEnableTools} onSend={chat.sendMessage} onStop={chat.stopStreaming} />
      </main>
      <ActivityLogDrawer open={chat.drawerOpen} storageBackend={chat.storageBackend} logs={chat.logs} tools={chat.tools} onClose={() => chat.setDrawerOpen(false)} onRefresh={chat.refreshLogs} />
      <McpServersDrawer
        open={mcp.drawerOpen} servers={mcp.servers} busy={mcp.busy}
        onClose={() => mcp.setDrawerOpen(false)}
        onOpenAdd={() => { mcp.setEditing(null); mcp.setError(null); mcp.setModalOpen(true); }}
        onEdit={(srv) => { mcp.setEditing(srv); mcp.setError(null); mcp.setModalOpen(true); }}
        onToggle={mcp.toggleEnabled} onDiscover={mcp.rediscover} onDelete={mcp.removeServer}
        onTryToolInChat={(prompt) => { mcp.setDrawerOpen(false); void chat.sendMessage(prompt); }}
      />
      <McpServerModal
        key={mcp.editing?.id ?? (mcp.modalOpen ? "new" : "closed")}
        open={mcp.modalOpen} editing={mcp.editing} busy={mcp.busy} error={mcp.error}
        onClose={() => { mcp.setModalOpen(false); mcp.setEditing(null); }}
        onSave={mcp.saveServer}
      />
    </div>
  );
}
