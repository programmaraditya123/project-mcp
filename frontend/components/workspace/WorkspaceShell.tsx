"use client";

import { SparkleIcon } from "@/components/icons/BrandIcons";
import { LogoutIcon } from "@/components/icons/StatusIcons";
import type { PublicUser } from "@/types/auth.types";
import styles from "./WorkspaceShell.module.scss";

export interface WorkspaceShellProps {
  user: PublicUser;
  onLogout: () => Promise<void>;
}

/** Gemini/Claude/ChatGPT-inspired authenticated workspace shell. */
export function WorkspaceShell({ user, onLogout }: WorkspaceShellProps) {
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div>
          <div className={styles.brandRow}>
            <SparkleIcon size={22} />
            <span>Project-MCP</span>
          </div>
          <button type="button" className={styles.newChatBtn}>
            + New MCP conversation
          </button>
        </div>

        <div className={styles.userFooter}>
          <div className={styles.userMeta}>
            <span className={styles.userName}>{user.displayName}</span>
            <span className={styles.userHandle}>
              {user.username ? `@${user.username}` : user.email}
            </span>
          </div>
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={() => void onLogout()}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogoutIcon size={18} />
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <div className={styles.hero}>
          <h1 className={styles.heroTitle}>Hello, {user.displayName.split(" ")[0]}</h1>
          <p className={styles.heroSubtitle}>
            Your Google session is active ({user.username ? `@${user.username}` : user.email}).
            MCP chat &amp; Krutrim orchestration connect here next.
          </p>
          <div className={styles.composerBox}>
            <span>Ask anything or invoke an MCP tool...</span>
            <SparkleIcon size={20} />
          </div>
        </div>
      </main>
    </div>
  );
}
