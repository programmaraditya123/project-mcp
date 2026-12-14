"use client";

import { useRouter } from "next/navigation";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ChatMessageList } from "@/components/chat/ChatMessageList";
import { WorkspaceDrawers } from "@/components/workspace/WorkspaceDrawers";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import { WorkspaceSidebar } from "@/components/workspace/WorkspaceSidebar";
import { useChat } from "@/hooks/useChat";
import { useMcpServers } from "@/hooks/useMcpServers";
import type { PublicUser } from "@/types/auth.types";
import styles from "./WorkspaceShell.module.scss";

export interface WorkspaceShellProps { user: PublicUser; onLogout: () => Promise<void>; }

const QUICK_PROMPTS = [
  "Calculate (128 * 42) / 7 using the math tool",
  "What is the current UTC time?",
  'Validate this JSON: {"service": "mcp", "live": true}',
];

/** ChatGPT-inspired Project-MCP workspace with collapsible rail and centered hero composer. */
export function WorkspaceShell({ user, onLogout }: WorkspaceShellProps) {
  const router = useRouter();
  const chat = useChat();
  const mcp = useMcpServers();
  const openPlugins = () => router.push("/plugins");
  const openLibrary = () => router.push("/library");

  const composer = (
    <ChatComposer
      isStreaming={chat.isStreaming} enableTools={chat.enableTools} toolsCount={chat.tools.length}
      activeModel={chat.selectedModel} error={chat.error} centered={chat.messages.length === 0}
      onToggleTools={chat.setEnableTools} onSend={chat.sendMessage} onStop={chat.stopStreaming}
      onOpenMcp={openPlugins}
    />
  );

  return (
    <div className={styles.shell}>
      <WorkspaceSidebar
        user={user} activeRoute="chat" activeId={chat.conversationId} activeMessages={chat.messages}
        conversations={chat.conversations} serversCount={mcp.servers.length}
        onNewChat={chat.resetConversation} onSelectConversation={(id) => void chat.selectConversation(id)}
        onTogglePin={(id, p) => void chat.togglePinConversation(id, p)} onDeleteConversation={(id) => void chat.deleteConversation(id)}
        onOpenLibrary={openLibrary} onOpenMcp={openPlugins} onLogout={onLogout}
      />
      <main className={styles.main}>
        <WorkspaceHeader
          selectedProvider={chat.selectedProvider} selectedModel={chat.selectedModel}
          models={chat.catalog?.models ?? []} configured={chat.catalog?.configured ?? false}
          serversCount={mcp.servers.length} onNewChat={chat.resetConversation}
          onOpenMcp={openPlugins} onSelectModel={chat.switchModel}
        />
        {chat.messages.length === 0 ? (
          <section className={styles.emptyStage}>
            <h1 className={styles.heroTitle}>Where should we begin?</h1>
            <div className={styles.composerHalo}>{composer}</div>
            <div className={styles.starterRow}>
              {QUICK_PROMPTS.map((p) => (
                <button key={p} type="button" className={styles.starterChip} onClick={() => void chat.sendMessage(p)}>{p}</button>
              ))}
            </div>
          </section>
        ) : (
          <><ChatMessageList activeModel={chat.selectedModel} messages={chat.messages} />{composer}</>
        )}
      </main>
      <WorkspaceDrawers mcp={mcp} />
    </div>
  );
}
