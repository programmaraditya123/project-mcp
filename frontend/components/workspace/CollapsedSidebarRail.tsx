"use client";

import { SparkleIcon } from "@/components/icons/BrandIcons";
import { ToolWrenchIcon } from "@/components/icons/ChatIcons";
import { ChatBubbleIcon, LibraryIcon } from "@/components/icons/LibraryIcons";
import { ComposeIcon, PinIcon, SearchIcon } from "@/components/icons/NavIcons";
import { getUserInitials } from "@/components/theme/ThemeProvider";
import type { PublicUser } from "@/types/auth.types";
import styles from "./WorkspaceSidebar.module.scss";

export interface CollapsedSidebarRailProps {
  user: PublicUser;
  activeRoute: "chat" | "library" | "plugins";
  onExpand: () => void;
  onNewChat: () => void;
  onGoChat: () => void;
  onOpenLibrary: () => void;
  onOpenPlugins: () => void;
}

/** Narrow icon-only collapsed sidebar rail matching the ChatGPT mini rail. */
export function CollapsedSidebarRail({
  user, activeRoute, onExpand, onNewChat, onGoChat, onOpenLibrary, onOpenPlugins,
}: CollapsedSidebarRailProps) {
  return (
    <aside className={styles.collapsedRail} aria-label="Collapsed workspace navigation">
      <div className={styles.railTop}>
        <button type="button" className={styles.railBrandBtn} onClick={onExpand} aria-label="Expand sidebar" title="Expand sidebar">
          <SparkleIcon size={21} />
        </button>
        <button type="button" className={styles.railBtn} onClick={onNewChat} aria-label="New chat" title="New chat">
          <ComposeIcon size={18} />
        </button>
        <button type="button" className={styles.railBtn} onClick={onExpand} aria-label="Search chats" title="Search chats">
          <SearchIcon size={18} />
        </button>
        <button type="button" className={styles.railBtn} onClick={onExpand} aria-label="Pinned chats" title="Pinned chats">
          <PinIcon size={18} />
        </button>
        <button type="button" className={`${styles.railBtn} ${activeRoute === "chat" ? styles.railBtnActive : ""}`} onClick={onGoChat} aria-label="Chats" title="Chats">
          <ChatBubbleIcon size={18} />
        </button>
        <button type="button" className={`${styles.railBtn} ${activeRoute === "library" ? styles.railBtnActive : ""}`} onClick={onOpenLibrary} aria-label="Library" title="Library">
          <LibraryIcon size={18} />
        </button>
        <button type="button" className={`${styles.railBtn} ${activeRoute === "plugins" ? styles.railBtnActive : ""}`} onClick={onOpenPlugins} aria-label="Plugins" title="Plugins">
          <ToolWrenchIcon size={18} />
        </button>
      </div>
      <button type="button" className={styles.railAvatarBtn} onClick={onExpand} aria-label={user.displayName} title={user.displayName}>
        <span className={styles.avatar}>{getUserInitials(user.displayName)}</span>
      </button>
    </aside>
  );
}
