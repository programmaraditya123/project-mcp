"use client";

import { ModelSwitcher } from "@/components/chat/ModelSwitcher";
import { ComposeIcon, SidebarToggleIcon } from "@/components/icons/NavIcons";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useUiStore } from "@/stores/uiStore";
import type { ModelDescriptor } from "@/types/chat.types";
import styles from "./WorkspaceHeader.module.scss";

export interface WorkspaceHeaderProps {
  selectedProvider: string;
  selectedModel: string;
  models: ModelDescriptor[];
  configured: boolean;
  onNewChat: () => void;
  onSelectModel: (provider: string, model: string) => Promise<void>;
}

/** Minimal ChatGPT-style top header with mobile rail toggle, model switcher, and theme switch. */
export function WorkspaceHeader({
  selectedProvider,
  selectedModel,
  models,
  configured,
  onNewChat,
  onSelectModel,
}: WorkspaceHeaderProps) {
  const { setSidebarOpen } = useUiStore();

  return (
    <header className={styles.header}>
      <div className={styles.leftGroup}>
        <div className={styles.mobileControls}>
          <button type="button" className={styles.iconBtn} onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">
            <SidebarToggleIcon size={18} />
          </button>
          <button type="button" className={styles.iconBtn} onClick={onNewChat} aria-label="New chat">
            <ComposeIcon size={17} />
          </button>
        </div>
        <ModelSwitcher
          provider={selectedProvider}
          model={selectedModel}
          models={models}
          configured={configured}
          onSelect={onSelectModel}
        />
      </div>
      <div className={styles.rightGroup}>
        <ThemeToggle variant="pill" />
      </div>
    </header>
  );
}
