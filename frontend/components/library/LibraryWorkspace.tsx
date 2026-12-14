"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { UsernameSetupModal } from "@/components/auth/UsernameSetupModal";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { ComposeIcon, SidebarToggleIcon } from "@/components/icons/NavIcons";
import { LibraryView } from "@/components/library/LibraryView";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { WorkspaceDrawers } from "@/components/workspace/WorkspaceDrawers";
import { WorkspaceSidebar } from "@/components/workspace/WorkspaceSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useChat } from "@/hooks/useChat";
import { useMcpServers } from "@/hooks/useMcpServers";
import { buildLibraryItems, type LibraryCardItem } from "@/lib/libraryItems";
import { useUiStore } from "@/stores/uiStore";
import styles from "@/components/workspace/WorkspaceShell.module.scss";
import pageStyles from "@/app/page.module.scss";

/** Protected /library workspace page sharing the sidebar and rendering Library cards. */
export function LibraryWorkspace() {
  const router = useRouter();
  const auth = useAuth(true);
  const chat = useChat();
  const mcp = useMcpServers();
  const { setSidebarOpen } = useUiStore();

  useEffect(() => {
    if (auth.isHydrated && !auth.user) router.replace("/login");
  }, [auth.isHydrated, auth.user, router]);

  if (!auth.isHydrated || !auth.user) {
    return (
      <main className={pageStyles.loadingScreen}>
        <div className={pageStyles.loadingInner}><SparkleIcon size={28} /><span>Loading Library...</span></div>
      </main>
    );
  }

  const goNewChat = () => { chat.resetConversation(); router.push("/"); };
  const handleSelectItem = (item: LibraryCardItem) => {
    if (item.conversationId) {
      void chat.selectConversation(item.conversationId);
      router.push("/");
      return;
    }
    router.push("/plugins");
  };
  const items = buildLibraryItems(chat.conversations, chat.tools);

  return (
    <div className={styles.shell}>
      <WorkspaceSidebar
        user={auth.user} activeRoute="library" activeId={chat.conversationId} activeMessages={chat.messages}
        conversations={chat.conversations} serversCount={mcp.servers.length}
        onNewChat={goNewChat} onSelectConversation={(id) => { void chat.selectConversation(id); router.push("/"); }}
        onTogglePin={(id, p) => void chat.togglePinConversation(id, p)} onDeleteConversation={(id) => void chat.deleteConversation(id)}
        onOpenLibrary={() => router.push("/library")} onOpenMcp={() => router.push("/plugins")} onLogout={auth.logout}
      />
      <main className={styles.main}>
        <header className={styles.pluginTopBar}>
          <div className={styles.pluginTopLeft}>
            <div className={styles.mobileOnly}>
              <button type="button" className={styles.topIconBtn} onClick={() => setSidebarOpen(true)} aria-label="Open sidebar"><SidebarToggleIcon size={18} /></button>
              <button type="button" className={styles.topIconBtn} onClick={goNewChat} aria-label="New chat"><ComposeIcon size={17} /></button>
            </div>
          </div>
          <ThemeToggle variant="pill" />
        </header>
        <LibraryView items={items} onNew={goNewChat} onSelectItem={handleSelectItem} />
      </main>
      <WorkspaceDrawers mcp={mcp} />
      {auth.needsUsername && <UsernameSetupModal user={auth.user} isLoading={auth.isLoading} apiError={auth.error} onSubmit={auth.submitUsername} />}
    </div>
  );
}
