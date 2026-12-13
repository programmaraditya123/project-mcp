"use client";

import { useCallback, useEffect } from "react";
import {
  claimUsername,
  logoutSession,
  refreshSession,
  signInWithGoogle,
} from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";

let hydrationStarted = false;

/** Manage Google-only auth session hydration, login, username setup, and logout. */
export function useAuth(autoHydrate = true) {
  const store = useAuthStore();

  useEffect(() => {
    if (!autoHydrate || store.isHydrated || hydrationStarted) return;
    hydrationStarted = true;
    store.setLoading(true);
    refreshSession()
      .then((session) => store.setSession(session))
      .catch(() => store.clearSession())
      .finally(() => {
        hydrationStarted = false;
      });
  }, [autoHydrate, store]);

  const authenticateGoogle = useCallback(
    async (credential: string) => {
      store.setLoading(true);
      store.setError(null);
      try {
        const session = await signInWithGoogle(credential);
        store.setSession(session);
        return session;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Google sign-in failed";
        store.setError(message);
        return null;
      }
    },
    [store]
  );

  const submitUsername = useCallback(
    async (username: string) => {
      store.setLoading(true);
      store.setError(null);
      try {
        const user = await claimUsername(username);
        store.setUser(user);
        store.setLoading(false);
        return user;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not save username";
        store.setError(message);
        return null;
      }
    },
    [store]
  );

  const logout = useCallback(async () => {
    try {
      await logoutSession();
    } finally {
      store.clearSession();
    }
  }, [store]);

  return {
    ...store,
    authenticateGoogle,
    submitUsername,
    logout,
  };
}
