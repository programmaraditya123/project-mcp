"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { UsernameSetupModal } from "@/components/auth/UsernameSetupModal";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { ComposeIcon, SidebarToggleIcon } from "@/components/icons/NavIcons";
import { PluginsCatalogView } from "@/components/plugins/PluginsCatalogView";
import type { McpPluginPreset } from "@/components/plugins/pluginCatalogData";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { WorkspaceDrawers } from "@/components/workspace/WorkspaceDrawers";
import { WorkspaceSidebar } from "@/components/workspace/WorkspaceSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useChat } from "@/hooks/useChat";
import { useMcpServers } from "@/hooks/useMcpServers";
import { useUiStore } from "@/stores/uiStore";
import styles from "@/components/workspace/WorkspaceShell.module.scss";
import pageStyles from "@/app/page.module.scss";

/** Protected /plugins workspace page sharing the sidebar and rendering the Plugins directory. */
export function PluginsWorkspace() {
  const router = useRouter();
  const auth = useAuth(true);
  const chat = useChat();
  const mcp = useMcpServers();
  const { setSidebarOpen } = useUiStore();
  const [preset, setPreset] = useState<McpPluginPreset | null>(null);

  useEffect(() => {
    if (auth.isHydrated && !auth.user) router.replace("/login");
  }, [auth.isHydrated, auth.user, router]);

  if (!auth.isHydrated || !auth.user) {
    return (
      <main className={pageStyles.loadingScreen}>
        <div className={pageStyles.loadingInner}><SparkleIcon size={28} /><span>Loading Plugins...</span></div>
      </main>
    );
  }

  const openModalWith = (item: McpPluginPreset | null) => {
    setPreset(item); mcp.setEditing(null); mcp.setDiscovery(null); mcp.setError(null); mcp.setModalOpen(true);
  };
  const goChat = () => { chat.resetConversation(); router.push("/"); };

  return (
    <div className={styles.shell}>
      <WorkspaceSidebar
        user={auth.user} activeRoute="plugins" activeId={chat.conversationId} activeMessages={chat.messages}
        conversations={chat.conversations} serversCount={mcp.servers.length}
        onNewChat={goChat} onSelectConversation={(id) => { void chat.selectConversation(id); router.push("/"); }}
        onTogglePin={(id, p) => void chat.togglePinConversation(id, p)} onDeleteConversation={(id) => void chat.deleteConversation(id)}
        onOpenLibrary={() => router.push("/library")} onOpenMcp={() => router.push("/plugins")} onLogout={auth.logout}
      />
      <main className={styles.main}>
        <header className={styles.pluginTopBar}>
          <div className={styles.pluginTopLeft}>
            <div className={styles.mobileOnly}>
              <button type="button" className={styles.topIconBtn} onClick={() => setSidebarOpen(true)} aria-label="Open sidebar"><SidebarToggleIcon size={18} /></button>
              <button type="button" className={styles.topIconBtn} onClick={goChat} aria-label="New chat"><ComposeIcon size={17} /></button>
            </div>
          </div>
          <ThemeToggle variant="pill" />
        </header>
        <PluginsCatalogView
          servers={mcp.servers} tools={chat.tools} onAddCustom={() => openModalWith(null)} onAddPreset={openModalWith}
          onManageDrawer={() => mcp.setDrawerOpen(true)}
          onManageServer={(id) => { mcp.setDrawerOpen(true); void mcp.openDetails(id); }}
        />
      </main>
      <WorkspaceDrawers mcp={mcp} preset={preset} />
      {auth.needsUsername && <UsernameSetupModal user={auth.user} isLoading={auth.isLoading} apiError={auth.error} onSubmit={auth.submitUsername} />}
    </div>
  );
}
