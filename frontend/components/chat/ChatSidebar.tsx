"use client";

import { useState } from "react";
import Link from "next/link";
import type { AuthUser } from "../../types/auth";
import { LogOutIcon, SettingsIcon, UserIcon, WrenchIcon } from "../ui/AccountIcons";
import { CloseIcon, MenuIcon, MessageIcon, PlusIcon, TrashIcon } from "../ui/ChatIcons";
import { BrandLogo } from "../ui/Icons";
import { SITE_DOMAIN, SITE_NAME, type ChatConversation } from "./chatTypes";
import styles from "./chat.module.scss";

interface ChatSidebarProps {
  conversations: ChatConversation[]; activeId: string; isOpen: boolean; user: AuthUser | null;
  onClose(): void; onNewChat(): void; onSelectChat(id: string): void; onDeleteChat(id: string): void; onLogout(): Promise<void>;
}

/** Responsive sidebar with chat history and bottom-left dot + hamburger account menu. */
export function ChatSidebar({
  conversations, activeId, isOpen, user, onClose, onNewChat, onSelectChat, onDeleteChat, onLogout,
}: ChatSidebarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeAll = () => { setMenuOpen(false); onClose(); };

  return (
    <>
      {isOpen && <button type="button" className={styles.backdrop} aria-label="Close sidebar" onClick={closeAll} />}
      <aside className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ""}`} aria-label="Chat navigation">
        <div className={styles.sidebarHead}>
          <Link href="/" className={styles.brandLink} onClick={closeAll}><BrandLogo size={26} /><span>{SITE_NAME}</span></Link>
          <button type="button" className={styles.closeBtn} onClick={closeAll} aria-label="Close menu"><CloseIcon size={18} /></button>
        </div>

        <button type="button" className={styles.newChatBtn} onClick={() => { onNewChat(); closeAll(); }}>
          <PlusIcon size={16} /><span>New chat</span>
        </button>

        <div className={styles.historyWrap}>
          <p className={styles.historyLabel}>Recent chats</p>
          {conversations.map((chat) => (
            <div key={chat.id} className={`${styles.historyRow} ${chat.id === activeId ? styles.historyRowActive : ""}`}>
              <button type="button" className={styles.historyBtn} onClick={() => { onSelectChat(chat.id); closeAll(); }}>
                <MessageIcon size={15} /><span>{chat.title}</span>
              </button>
              {conversations.length > 1 && (
                <button type="button" className={styles.deleteBtn} aria-label={`Delete ${chat.title}`} onClick={() => onDeleteChat(chat.id)}><TrashIcon size={14} /></button>
              )}
            </div>
          ))}
        </div>

        <div className={styles.sidebarFoot}>
          <div className={styles.accountMenuWrap}>
            {menuOpen && (
              <div className={styles.accountPopover} role="menu" aria-label="Account menu">
                <Link href="/profile" role="menuitem" className={styles.menuItem} onClick={closeAll}><UserIcon size={15} /><span>Profile</span></Link>
                <Link href="/settings" role="menuitem" className={styles.menuItem} onClick={closeAll}><SettingsIcon size={15} /><span>Settings</span></Link>
                <Link href="/settings#tools" role="menuitem" className={styles.menuItem} onClick={closeAll}><WrenchIcon size={15} /><span>Add tools</span></Link>
                <div className={styles.menuDivider} />
                {user ? (
                  <button type="button" role="menuitem" className={styles.menuItem} onClick={() => { closeAll(); void onLogout(); }}><LogOutIcon size={15} /><span>Sign out</span></button>
                ) : (
                  <Link href="/auth" role="menuitem" className={styles.menuItem} onClick={closeAll}><UserIcon size={15} /><span>Sign in</span></Link>
                )}
              </div>
            )}
            <button type="button" className={styles.accountTrigger} aria-label="Open account menu" aria-expanded={menuOpen} aria-haspopup="menu" onClick={() => setMenuOpen((prev) => !prev)}>
              <span className={styles.accountTriggerLeft}>
                <span className={user ? styles.liveDot : styles.offlineDot} aria-hidden="true" />
                <span>{user ? `@${user.username}` : "Account"}</span>
              </span>
              <MenuIcon size={17} />
            </button>
          </div>
          {/* <span className={styles.domainTag}>{SITE_DOMAIN}</span> */}
        </div>
      </aside>
    </>
  );
}
