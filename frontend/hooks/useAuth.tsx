"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { authApi } from "../lib/authApi";
import {
  AUTO_REFRESH_INTERVAL_MS,
  type AuthSessionResponse,
  type AuthUser,
  type SupportedPhoneCountry,
} from "../types/auth";

interface PhoneVerifyInput { requestId: string; code: string; country: SupportedPhoneCountry; phoneNumber: string; username?: string; }

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  error: string | null;
  lastRefreshedAt: string | null;
  nextRefreshAt: string | null;
  loginWithGoogle(idToken: string, username?: string): Promise<void>;
  verifyPhoneCode(input: PhoneVerifyInput): Promise<void>;
  applySession(session: AuthSessionResponse): void;
  refreshNow(): Promise<boolean>;
  logout(): Promise<void>;
  clearError(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [nextRefreshAt, setNextRefreshAt] = useState<string | null>(null);

  const applySession = useCallback((session: AuthSessionResponse) => {
    setUser(session.user);
    setAccessToken(session.accessToken);
    setLastRefreshedAt(session.refreshedAt);
    setNextRefreshAt(new Date(Date.now() + AUTO_REFRESH_INTERVAL_MS).toISOString());
    setError(null);
  }, []);

  const clearSession = useCallback(() => {
    setUser(null); setAccessToken(null); setLastRefreshedAt(null); setNextRefreshAt(null);
  }, []);

  const refreshNow = useCallback(async () => {
    try { applySession(await authApi.refreshSession()); return true; } catch { clearSession(); return false; }
  }, [applySession, clearSession]);

  useEffect(() => {
    let active = true;
    authApi.refreshSession().then((s) => { if (active) applySession(s); }).catch(() => { if (active) clearSession(); }).finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [applySession, clearSession]);

  useEffect(() => {
    if (!accessToken) return;
    const timer = window.setInterval(() => { void refreshNow(); }, AUTO_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [accessToken, refreshNow]);

  const loginWithGoogle = useCallback(async (idToken: string, username?: string) => { setError(null); applySession(await authApi.loginWithGoogle(idToken, username)); }, [applySession]);
  const verifyPhoneCode = useCallback(async (input: PhoneVerifyInput) => { setError(null); applySession(await authApi.verifyPhoneCode(input)); }, [applySession]);
  const logout = useCallback(async () => { await authApi.logout().catch(() => undefined); clearSession(); }, [clearSession]);
  const clearError = useCallback(() => setError(null), []);
  const value = useMemo(() => ({ user, accessToken, isLoading, error, lastRefreshedAt, nextRefreshAt, loginWithGoogle, verifyPhoneCode, applySession, refreshNow, logout, clearError }), [user, accessToken, isLoading, error, lastRefreshedAt, nextRefreshAt, loginWithGoogle, verifyPhoneCode, applySession, refreshNow, logout, clearError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
