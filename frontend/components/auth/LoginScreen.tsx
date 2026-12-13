"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { UsernameSetupModal } from "@/components/auth/UsernameSetupModal";
import { useAuth } from "@/hooks/useAuth";
import styles from "@/app/login/login.module.scss";

/** Client login flow managing Google OAuth sign-in and first-time username claim. */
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
        <p className={styles.loader}>Restoring session...</p>
      </main>
    );
  }

  return (
    <main className={styles.container}>
      <AuthCard
        isLoading={isLoading}
        error={error}
        onGoogleCredential={authenticateGoogle}
      />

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
