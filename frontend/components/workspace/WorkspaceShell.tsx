"use client";

import { ActivityLogDrawer } from "@/components/chat/ActivityLogDrawer";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ChatMessageList } from "@/components/chat/ChatMessageList";
import { ModelSwitcher } from "@/components/chat/ModelSwitcher";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { DatabaseIcon, PlusIcon } from "@/components/icons/ChatIcons";
import { LogoutIcon } from "@/components/icons/StatusIcons";
import { useChat } from "@/hooks/useChat";
import type { PublicUser } from "@/types/auth.types";
import styles from "./WorkspaceShell.module.scss";

export interface WorkspaceShellProps {
  user: PublicUser;
  onLogout: () => Promise<void>;
}

/** Gemini/Claude/ChatGPT-inspired workspace with Krutrim streaming, model switching, and logs. */
export function WorkspaceShell({ user, onLogout }: WorkspaceShellProps) {
  const chat = useChat();
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div>
          <div className={styles.brandRow}>
            <SparkleIcon size={22} />
            <span>Project-MCP</span>
          </div>
          <button type="button" className={styles.actionBtn} onClick={chat.resetConversation}>
            <PlusIcon size={16} />
            <span>New MCP conversation</span>
          </button>
          <button type="button" className={styles.actionBtn} onClick={() => chat.setDrawerOpen(true)}>
            <DatabaseIcon size={16} />
            <span>Cassandra Logs ({chat.logs.length})</span>
          </button>
          <ModelSwitcher
            provider={chat.selectedProvider}
            model={chat.selectedModel}
            models={chat.catalog?.models ?? []}
            configured={chat.catalog?.configured ?? false}
            onSelect={chat.switchModel}
          />
        </div>
        <div className={styles.userFooter}>
          <div className={styles.userMeta}>
            <span className={styles.userName}>{user.displayName}</span>
            <span className={styles.userHandle}>{user.username ? `@${user.username}` : user.email}</span>
          </div>
          <button type="button" className={styles.logoutBtn} onClick={() => void onLogout()} aria-label="Sign out">
            <LogoutIcon size={18} />
          </button>
        </div>
      </aside>
      <main className={styles.main}>
        <ChatMessageList username={user.username ?? user.displayName} activeModel={chat.selectedModel} messages={chat.messages} onPromptSelect={(p) => void chat.sendMessage(p)} />
        <ChatComposer isStreaming={chat.isStreaming} enableTools={chat.enableTools} activeModel={chat.selectedModel} error={chat.error} onToggleTools={chat.setEnableTools} onSend={chat.sendMessage} onStop={chat.stopStreaming} />
      </main>
      <ActivityLogDrawer open={chat.drawerOpen} storageBackend={chat.storageBackend} logs={chat.logs} tools={chat.tools} onClose={() => chat.setDrawerOpen(false)} onRefresh={chat.refreshLogs} />
    </div>
  );
}
