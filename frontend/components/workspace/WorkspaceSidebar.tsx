"use client";

import { ModelSwitcher } from "@/components/chat/ModelSwitcher";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { DatabaseIcon, PlusIcon, ToolWrenchIcon } from "@/components/icons/ChatIcons";
import { LogoutIcon } from "@/components/icons/StatusIcons";
import type { PublicUser } from "@/types/auth.types";
import type { ModelDescriptor } from "@/types/chat.types";
import styles from "./WorkspaceShell.module.scss";

export interface WorkspaceSidebarProps {
  user: PublicUser;
  selectedProvider: string;
  selectedModel: string;
  models: ModelDescriptor[];
  configured: boolean;
  logsCount: number;
  serversCount: number;
  onNewChat: () => void;
  onOpenMcp: () => void;
  onOpenLogs: () => void;
  onSelectModel: (provider: string, model: string) => Promise<void>;
  onLogout: () => Promise<void>;
}

/** Workspace navigation rail with MCP servers, Cassandra logs, model switcher, and user footer. */
export function WorkspaceSidebar({
  user, selectedProvider, selectedModel, models, configured, logsCount, serversCount,
  onNewChat, onOpenMcp, onOpenLogs, onSelectModel, onLogout,
}: WorkspaceSidebarProps) {
  return (
    <aside className={styles.sidebar}>
      <div>
        <div className={styles.brandRow}>
          <SparkleIcon size={22} />
          <span>Project-MCP</span>
        </div>
        <button type="button" className={styles.actionBtn} onClick={onNewChat}>
          <PlusIcon size={16} />
          <span>New MCP conversation</span>
        </button>
        <button type="button" className={styles.actionBtn} onClick={onOpenMcp}>
          <ToolWrenchIcon size={16} />
          <span>MCP Servers ({serversCount})</span>
        </button>
        <button type="button" className={styles.actionBtn} onClick={onOpenLogs}>
          <DatabaseIcon size={16} />
          <span>Cassandra Logs ({logsCount})</span>
        </button>
        <ModelSwitcher
          provider={selectedProvider}
          model={selectedModel}
          models={models}
          configured={configured}
          onSelect={onSelectModel}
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
  );
}
