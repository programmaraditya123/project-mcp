"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { UsernameSetupModal } from "@/components/auth/UsernameSetupModal";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useAuth } from "@/hooks/useAuth";
import styles from "@/app/page.module.scss";

/** Protected home workspace screen enforcing Google session and username setup. */
export function HomeScreen() {
  const router = useRouter();
  const {
    user,
    needsUsername,
    isHydrated,
    isLoading,
    error,
    submitUsername,
    logout,
  } = useAuth(true);

  useEffect(() => {
    if (isHydrated && !user) {
      router.replace("/login");
    }
  }, [isHydrated, user, router]);

  if (!isHydrated || !user) {
    return (
      <main className={styles.loadingScreen}>
        <div className={styles.loadingInner}>
          <SparkleIcon size={28} />
          <span>Loading Project-MCP workspace...</span>
        </div>
      </main>
    );
  }

  return (
    <>
      <WorkspaceShell user={user} onLogout={logout} />
      {needsUsername && (
        <UsernameSetupModal
          user={user}
          isLoading={isLoading}
          apiError={error}
          onSubmit={submitUsername}
        />
      )}
    </>
  );
}
