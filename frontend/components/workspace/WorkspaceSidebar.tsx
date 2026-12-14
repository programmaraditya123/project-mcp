"use client";

import { useState } from "react";
import { ToolWrenchIcon } from "@/components/icons/ChatIcons";
import { LibraryIcon } from "@/components/icons/LibraryIcons";
import { ComposeIcon, SearchIcon, SidebarToggleIcon } from "@/components/icons/NavIcons";
import { LogoutIcon } from "@/components/icons/StatusIcons";
import { getUserInitials } from "@/components/theme/ThemeProvider";
import { CollapsedSidebarRail } from "@/components/workspace/CollapsedSidebarRail";
import { SidebarChats } from "@/components/workspace/SidebarChats";
import { useUiStore } from "@/stores/uiStore";
import type { PublicUser } from "@/types/auth.types";
import type { ChatMessageItem, ConversationRecord } from "@/types/chat.types";
import styles from "./WorkspaceSidebar.module.scss";

export interface WorkspaceSidebarProps {
  user: PublicUser; activeRoute?: "chat" | "library" | "plugins"; activeId: string; activeMessages: ChatMessageItem[];
  conversations: ConversationRecord[]; serversCount: number;
  onNewChat: () => void; onSelectConversation: (id: string) => void;
  onTogglePin: (id: string, nextPinned: boolean) => void; onDeleteConversation: (id: string) => void;
  onOpenLibrary: () => void; onOpenMcp: () => void; onLogout: () => Promise<void>;
}

/** ChatGPT-inspired sidebar switching seamlessly between date-grouped history and collapsed icon rail. */
export function WorkspaceSidebar({
  user, activeRoute = "chat", activeId, activeMessages, conversations, serversCount,
  onNewChat, onSelectConversation, onTogglePin, onDeleteConversation, onOpenLibrary, onOpenMcp, onLogout,
}: WorkspaceSidebarProps) {
  const [showSearch, setShowSearch] = useState(false);
  const { sidebarOpen, setSidebarOpen, searchQuery, setSearchQuery } = useUiStore();
  if (!sidebarOpen) {
    return (
      <CollapsedSidebarRail
        user={user} activeRoute={activeRoute} onExpand={() => setSidebarOpen(true)}
        onNewChat={onNewChat} onGoChat={onNewChat} onOpenLibrary={onOpenLibrary} onOpenPlugins={onOpenMcp}
      />
    );
  }

  return (
    <>
      <div className={styles.mobileBackdrop} onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      <aside className={styles.sidebar} aria-label="Workspace navigation">
        <div>
          <div className={styles.topHeader}>
            <button type="button" className={styles.brandBtn} onClick={onNewChat}>Project-MCP</button>
            <div className={styles.iconGroup}>
              <button type="button" className={styles.iconBtn} onClick={() => setShowSearch((v) => !v)} aria-label="Search chats"><SearchIcon size={17} /></button>
              <button type="button" className={styles.iconBtn} onClick={() => setSidebarOpen(false)} aria-label="Collapse sidebar"><SidebarToggleIcon size={17} /></button>
            </div>
          </div>
          {showSearch && (
            <div className={styles.searchBox}>
              <SearchIcon size={14} />
              <input className={styles.searchInput} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search chats..." autoFocus />
            </div>
          )}
          <nav className={styles.navList}>
            <button type="button" className={`${styles.navItem} ${activeRoute === "chat" && activeMessages.length === 0 ? styles.navItemActive : ""}`} onClick={onNewChat}><span className={styles.navLeading}><ComposeIcon size={17} /><span>New chat</span></span></button>
            <button type="button" className={`${styles.navItem} ${activeRoute === "library" ? styles.navItemActive : ""}`} onClick={onOpenLibrary}><span className={styles.navLeading}><LibraryIcon size={17} /><span>Library</span></span></button>
            <button type="button" className={`${styles.navItem} ${activeRoute === "plugins" ? styles.navItemActive : ""}`} onClick={onOpenMcp}><span className={styles.navLeading}><ToolWrenchIcon size={17} /><span>Plugins</span></span>{serversCount > 0 && <span className={styles.navCount}>{serversCount}</span>}</button>
          </nav>
        </div>
        <SidebarChats conversations={conversations} activeId={activeId} searchQuery={searchQuery} onSelect={onSelectConversation} onTogglePin={onTogglePin} onDelete={onDeleteConversation} />
        <div className={styles.footer}>
          <div className={styles.userRow}>
            <div className={styles.userMain}>
              <span className={styles.avatar}>{getUserInitials(user.displayName)}</span>
              <div className={styles.userMeta}><span className={styles.userName}>{user.displayName}</span><span className={styles.userHandle}>{user.username ? `@${user.username}` : user.email}</span></div>
            </div>
            <button type="button" className={styles.logoutBtn} onClick={() => void onLogout()} aria-label="Sign out" title="Sign out"><LogoutIcon size={16} /></button>
          </div>
          <button type="button" className={styles.footerPill} onClick={onOpenMcp}><ToolWrenchIcon size={15} /><span>Manage MCP Servers</span></button>
        </div>
      </aside>
    </>
  );
}
