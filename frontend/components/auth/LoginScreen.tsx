"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { UsernameSetupModal } from "@/components/auth/UsernameSetupModal";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useAuth } from "@/hooks/useAuth";
import styles from "@/app/login/login.module.scss";

/** Client login flow managing Google OAuth sign-in, theme switching, and username setup. */
export function LoginScreen() {
  const router = useRouter();
  const {
    user,
    needsUsername,
    isHydrated,
    isLoading,
    error,
    authenticateGoogle,
    submitUsername,
  } = useAuth(true);

  useEffect(() => {
    if (isHydrated && user && !needsUsername) {
      router.replace("/");
    }
  }, [isHydrated, user, needsUsername, router]);

  if (!isHydrated) {
    return (
      <main className={styles.container}>
        <div className={styles.topBar}>
          <span className={styles.brandMark}>
            <SparkleIcon size={20} />
            <span>Project-MCP</span>
          </span>
          <ThemeToggle variant="segmented" />
        </div>
        <div className={styles.centerStage}>
          <p className={styles.loader}>Restoring session...</p>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.container}>
      <header className={styles.topBar}>
        <span className={styles.brandMark}>
          <SparkleIcon size={20} />
          <span>Project-MCP</span>
        </span>
        <ThemeToggle variant="segmented" />
      </header>
      <div className={styles.centerStage}>
        <AuthCard
          isLoading={isLoading}
          error={error}
          onGoogleCredential={authenticateGoogle}
        />
      </div>
      {user && needsUsername && (
        <UsernameSetupModal
          user={user}
          isLoading={isLoading}
          apiError={error}
          onSubmit={submitUsername}
        />
      )}
    </main>
  );
}
