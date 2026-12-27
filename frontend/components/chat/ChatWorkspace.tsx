"use client";

import { useEffect, useState } from "react";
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

/** Full-viewport TokenlessAI chat workspace loading Cassandra history when signed in. */
export function ChatWorkspace() {
  const { user, accessToken, logout } = useAuth();
  const [conversations, setConversations] = useState<ChatConversation[]>(() => [createEmptyConversation()]);
  const [activeId, setActiveId] = useState<string>(() => conversations[0]?.id ?? "");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    chatApi.listConversations(accessToken).then((items) => {
      if (!items.length) return;
      const loaded = items.map((c) => ({ id: c.conversation_id, backendId: c.conversation_id, title: c.title, messages: [] as ChatMessage[], updatedAt: c.updated_at }));
      setConversations((prev) => [...prev.filter((p) => !p.backendId && !p.messages.length).slice(0, 1), ...loaded]);
    }).catch(() => undefined);
  }, [accessToken]);

  const activeChat = conversations.find((c) => c.id === activeId) ?? conversations[0];
  async function handleSelectChat(id: string) {
    setActiveId(id);
    const target = conversations.find((c) => c.id === id);
    if (!accessToken || !target?.backendId || target.messages.length) return;
    try {
      const data = await chatApi.getConversationMessages(target.backendId, accessToken);
      const msgs: ChatMessage[] = data.messages.filter((m) => m.role !== "system").map((m) => ({ id: m.message_id, role: m.role as "user" | "assistant", content: m.content, createdAt: m.created_at }));
      setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, messages: msgs } : c)));
    } catch { /* ignore history load failure */ }
  }
  const handleNewChat = () => { const f = createEmptyConversation(); setConversations((p) => [f, ...p]); setActiveId(f.id); };
  const handleDeleteChat = (id: string) => setConversations((prev) => {
    const rem = prev.filter((item) => item.id !== id);
    if (!rem.length) { const f = createEmptyConversation(); setActiveId(f.id); return [f]; }
    if (id === activeId) setActiveId(rem[0].id);
    return rem;
  });
  async function handleSendMessage(content: string) {
    const now = new Date().toISOString(), userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content, createdAt: now };
    setConversations((prev) => prev.map((c) => c.id === activeChat.id ? { ...c, title: c.messages.length ? c.title : buildConversationTitle(content), messages: [...c.messages, userMsg], updatedAt: now } : c));
    setSending(true);
    try {
      const reply = await chatApi.sendMessage({ message: content, conversationId: activeChat.backendId, accessToken });
      const aMsg: ChatMessage = { id: reply.assistant_message.message_id, role: "assistant", content: reply.assistant_message.content, createdAt: reply.assistant_message.created_at, toolInvocation: reply.tool_invocation, tokensSaved: reply.estimated_tokens_saved, provider: reply.provider };
      setConversations((prev) => prev.map((c) => c.id === activeChat.id ? { ...c, backendId: reply.conversation_id, messages: [...c.messages, aMsg], updatedAt: aMsg.createdAt } : c));
    } catch {
      const fb: ChatMessage = { id: `a-${Date.now()}`, role: "assistant", content: `Message received: "${content}" — start FastAPI to enable live replies and Cassandra history.`, createdAt: now };
      setConversations((prev) => prev.map((c) => c.id === activeChat.id ? { ...c, messages: [...c.messages, fb], updatedAt: now } : c));
    } finally { setSending(false); }
  }
  return (
    <div className={styles.shell}>
      <ChatSidebar conversations={conversations} activeId={activeChat.id} isOpen={sidebarOpen} user={user} onClose={() => setSidebarOpen(false)} onNewChat={handleNewChat} onSelectChat={(id) => void handleSelectChat(id)} onDeleteChat={handleDeleteChat} onLogout={logout} />
      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button type="button" className={styles.menuBtn} onClick={() => setSidebarOpen(true)} aria-label="Open menu"><MenuIcon size={20} /></button>
            <span className={styles.modelPill}>{activeChat.messages.length ? activeChat.title : SITE_NAME}</span>
          </div>
          <Link href={user ? "/profile" : "/auth"} className={`${styles.profileIconBtn} ${user ? styles.profileIconActive : ""}`} aria-label={user ? `Open profile for @${user.username}` : "Sign in or open profile"} title={user ? `@${user.username}` : "Sign in"}><UserIcon size={18} /></Link>
        </header>
        <ChatMessageList messages={activeChat.messages} onPickPrompt={(prompt) => void handleSendMessage(prompt)} />
        <ChatComposer onSend={(msg) => void handleSendMessage(msg)} disabled={sending} />
      </main>
    </div>
  );
}
