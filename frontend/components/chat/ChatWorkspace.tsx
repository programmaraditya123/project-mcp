"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "../../hooks/useAuth";
import { UserIcon } from "../ui/AccountIcons";
import { MenuIcon } from "../ui/ChatIcons";
import { ChatComposer } from "./ChatComposer";
import { ChatMessageList } from "./ChatMessageList";
import { ChatSidebar } from "./ChatSidebar";
import {
  SITE_NAME,
  buildConversationTitle,
  createAssistantPreviewReply,
  createEmptyConversation,
  type ChatConversation,
} from "./chatTypes";
import styles from "./chat.module.scss";

/** Full-viewport responsive Claude/ChatGPT/Gemini-style chat workspace for TokenlessAI. */
export function ChatWorkspace() {
  const { user, logout } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>(() => [createEmptyConversation()]);
  const [activeId, setActiveId] = useState<string>(() => conversations[0]?.id ?? "");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeChat = conversations.find((chat) => chat.id === activeId) ?? conversations[0];

  function handleNewChat() {
    const fresh = createEmptyConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
  }

  function handleDeleteChat(id: string) {
    setConversations((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptyConversation();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) setActiveId(remaining[0].id);
      return remaining;
    });
  }

  function handleSendMessage(content: string) {
    const now = new Date().toISOString();
    const userMsg = { id: `u-${Date.now()}`, role: "user" as const, content, createdAt: now };
    const assistantMsg = { id: `a-${Date.now() + 1}`, role: "assistant" as const, content: createAssistantPreviewReply(content, user?.username), createdAt: now };
    setConversations((prev) =>
      prev.map((chat) => chat.id === activeChat.id
        ? { ...chat, title: chat.messages.length === 0 ? buildConversationTitle(content) : chat.title, messages: [...chat.messages, userMsg, assistantMsg], updatedAt: now }
        : chat),
    );
  }

  return (
    <div className={styles.shell}>
      <ChatSidebar conversations={conversations} activeId={activeChat.id} isOpen={sidebarOpen} user={user} onClose={() => setSidebarOpen(false)} onNewChat={handleNewChat} onSelectChat={setActiveId} onDeleteChat={handleDeleteChat} onLogout={logout} />
      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button type="button" className={styles.menuBtn} onClick={() => setSidebarOpen(true)} aria-label="Open menu"><MenuIcon size={20} /></button>
            <span className={styles.modelPill}>{activeChat.messages.length ? activeChat.title : SITE_NAME}</span>
          </div>
          <Link href={user ? "/profile" : "/auth"} className={`${styles.profileIconBtn} ${user ? styles.profileIconActive : ""}`} aria-label={user ? `Open profile for @${user.username}` : "Sign in or open profile"} title={user ? `@${user.username}` : "Sign in"}>
            <UserIcon size={18} />
          </Link>
        </header>
        <ChatMessageList messages={activeChat.messages} onPickPrompt={handleSendMessage} />
        <ChatComposer onSend={handleSendMessage} />
      </main>
    </div>
  );
}
