"use client";

import { useEffect, useState } from "react";
import type { AuthUser } from "../../types/auth";
import { RefreshIcon, ShieldIcon } from "../ui/Icons";
import styles from "./authComponents.module.scss";

interface AuthStatusPanelProps {
  user: AuthUser;
  lastRefreshedAt: string | null;
  nextRefreshAt: string | null;
  onRefresh(): Promise<boolean>;
  onLogout(): Promise<void>;
}

const formatTime = (iso: string | null) => {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
};

const formatCountdown = (targetIso: string | null, nowMs: number) => {
  if (!targetIso) return "05:00";
  const remaining = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  return `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;
};

const methodLabel = (method: AuthUser["primaryAuthMethod"]) =>
  method === "google" ? "Google Account" : method === "phone" ? "Telegram Phone" : "Voice Sign-In";

/** Authenticated account overview showing live 5-minute session auto-refresh status. */
export function AuthStatusPanel({ user, lastRefreshedAt, nextRefreshAt, onRefresh, onLogout }: AuthStatusPanelProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const initials = (user.displayName ?? user.username).slice(0, 2).toUpperCase();
  const handleRefresh = async () => { setRefreshing(true); await onRefresh().finally(() => setRefreshing(false)); };

  return (
    <section aria-label="Active account session">
      <div className={styles.dashboardHeader}>
        <div className={styles.avatar} aria-hidden="true">{initials}</div>
        <div>
          <h2 className={styles.userTitle}>{user.displayName ?? `@${user.username}`}</h2>
          <p className={styles.userSub}>@{user.username} · Signed in via {methodLabel(user.primaryAuthMethod)}</p>
        </div>
      </div>

      <div className={styles.refreshBar} role="status">
        <span className={styles.refreshLabel}>
          <ShieldIcon size={16} />
          Session refreshes automatically every 5 minutes
        </span>
        <span className={styles.countdown}>Next in {formatCountdown(nextRefreshAt, nowMs)}</span>
      </div>

      <dl className={styles.detailsGrid}>
        <div className={styles.detailBox}><dt>Email address</dt><dd>{user.email ?? "Not linked"}</dd></div>
        <div className={styles.detailBox}><dt>Verified phone</dt><dd>{user.phoneNumber ? `${user.phoneNumber} (${user.phoneCountryCode})` : "Not linked"}</dd></div>
        <div className={styles.detailBox}><dt>Last token refresh</dt><dd>{formatTime(lastRefreshedAt)}</dd></div>
        <div className={styles.detailBox}><dt>Voice sign-in</dt><dd>{user.voiceEnabled ? "Active" : "Coming soon"}</dd></div>
      </dl>

      <div className={styles.actionRow}>
        <button type="button" onClick={() => void handleRefresh()} disabled={refreshing} className={styles.secondaryBtn}>
          <RefreshIcon size={15} />
          <span>{refreshing ? "Refreshing…" : "Refresh session now"}</span>
        </button>
        <button type="button" onClick={() => void onLogout()} className={styles.secondaryBtn}>
          Sign out
        </button>
      </div>
    </section>
  );
}
