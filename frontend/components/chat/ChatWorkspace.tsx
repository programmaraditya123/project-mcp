"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "../../hooks/useAuth";
import { chatApi } from "../../lib/chatApi";
import { UserIcon } from "../ui/AccountIcons";
import { MenuIcon } from "../ui/ChatIcons";
import { ChatComposer } from "./ChatComposer";
import { ChatMessageList } from "./ChatMessageList";
import { ChatSidebar } from "./ChatSidebar";
import { SITE_NAME, buildConversationTitle, createEmptyConversation, type ChatConversation, type ChatMessage } from "./chatTypes";
import styles from "./chat.module.scss";

/** Full-viewport responsive TokenlessAI chat workspace wired to Fastify → FastAPI + Cassandra. */
export function ChatWorkspace() {
  const { user, accessToken, logout } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>(() => [createEmptyConversation()]);
  const [activeId, setActiveId] = useState<string>(() => conversations[0]?.id ?? "");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const activeChat = conversations.find((chat) => chat.id === activeId) ?? conversations[0];

  function handleNewChat() {
    const fresh = createEmptyConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
  }

  function handleDeleteChat(id: string) {
    setConversations((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      if (remaining.length === 0) { const fresh = createEmptyConversation(); setActiveId(fresh.id); return [fresh]; }
      if (id === activeId) setActiveId(remaining[0].id);
      return remaining;
    });
  }

  async function handleSendMessage(content: string) {
    const now = new Date().toISOString();
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content, createdAt: now };
    setConversations((prev) => prev.map((c) => c.id === activeChat.id
      ? { ...c, title: c.messages.length === 0 ? buildConversationTitle(content) : c.title, messages: [...c.messages, userMsg], updatedAt: now }
      : c));
    setSending(true);
    try {
      const reply = await chatApi.sendMessage({ message: content, conversationId: activeChat.backendId, accessToken });
      const assistantMsg: ChatMessage = {
        id: reply.assistant_message.message_id, role: "assistant", content: reply.assistant_message.content,
        createdAt: reply.assistant_message.created_at, toolInvocation: reply.tool_invocation,
        tokensSaved: reply.estimated_tokens_saved, provider: reply.provider,
      };
      setConversations((prev) => prev.map((c) => c.id === activeChat.id
        ? { ...c, backendId: reply.conversation_id, messages: [...c.messages, assistantMsg], updatedAt: assistantMsg.createdAt }
        : c));
    } catch {
      const fallback: ChatMessage = { id: `a-${Date.now()}`, role: "assistant", content: `Message received: "${content}" — start the FastAPI service to enable live responses and Cassandra persistence.`, createdAt: now };
      setConversations((prev) => prev.map((c) => c.id === activeChat.id ? { ...c, messages: [...c.messages, fallback], updatedAt: now } : c));
    } finally { setSending(false); }
  }

  const handleSendRef = async (content: string) => handleSendMessage(content);
  return (
    <div className={styles.shell}>
      <ChatSidebar conversations={conversations} activeId={activeChat.id} isOpen={sidebarOpen} user={user} onClose={() => setSidebarOpen(false)} onNewChat={handleNewChat} onSelectChat={setActiveId} onDeleteChat={handleDeleteChat} onLogout={logout} />
      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button type="button" className={styles.menuBtn} onClick={() => setSidebarOpen(true)} aria-label="Open menu"><MenuIcon size={20} /></button>
            <span className={styles.modelPill}>{activeChat.messages.length ? activeChat.title : SITE_NAME}</span>
          </div>
          <Link href={user ? "/profile" : "/auth"} className={`${styles.profileIconBtn} ${user ? styles.profileIconActive : ""}`} aria-label={user ? `Open profile for @${user.username}` : "Sign in or open profile"} title={user ? `@${user.username}` : "Sign in"}><UserIcon size={18} /></Link>
        </header>
        <ChatMessageList messages={activeChat.messages} onPickPrompt={(prompt) => void handleSendRef(prompt)} />
        <ChatComposer onSend={(msg) => void handleSendRef(msg)} disabled={sending} />
      </main>
    </div>
  );
}
