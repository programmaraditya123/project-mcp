"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AccountTopbar } from "../../components/account/AccountTopbar";
import { PERMISSIONS_STORAGE_KEY, PERMISSION_ITEMS, buildDefaultPermissions } from "../../components/account/accountConfig";
import styles from "../../components/account/account.module.scss";
import { SITE_DOMAIN, SITE_NAME } from "../../components/chat/chatTypes";
import { WrenchIcon } from "../../components/ui/AccountIcons";
import { useAuth } from "../../hooks/useAuth";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const [permissions, setPermissions] = useState<Record<string, boolean>>(() => buildDefaultPermissions());

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PERMISSIONS_STORAGE_KEY);
      if (saved) setPermissions((prev) => ({ ...prev, ...(JSON.parse(saved) as Record<string, boolean>) }));
    } catch { /* ignore storage errors */ }
  }, []);

  function togglePermission(key: string) {
    setPermissions((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try { window.localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  return (
    <div className={styles.shell}>
      <AccountTopbar active="settings" />
      <main className={styles.main}>
        <div className={styles.pageHeader}><h1>Settings</h1><p>Control permissions, tools, and session security for your {SITE_NAME} workspace.</p></div>
        <section className={styles.card} aria-labelledby="permissions-heading">
          <h2 id="permissions-heading">Permissions</h2>
          <p className={styles.cardSub}>New permissions will be added here over time as additional tools and controls launch.</p>
          <ul className={styles.permissionList}>
            {PERMISSION_ITEMS.map((item) => {
              const enabled = Boolean(permissions[item.key]);
              return (
                <li key={item.key} className={styles.permissionRow}>
                  <div><strong>{item.title}{item.comingSoon && <span className={styles.badge}>Coming soon</span>}</strong><p>{item.description}</p></div>
                  <button type="button" role="switch" aria-checked={enabled} aria-label={item.title} disabled={item.comingSoon} className={`${styles.switchBtn} ${enabled ? styles.switchOn : ""}`} onClick={() => togglePermission(item.key)}>
                    <span className={styles.switchKnob} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <section id="tools" className={styles.card} aria-labelledby="tools-heading">
          <h2 id="tools-heading">Add tools</h2>
          <p className={styles.cardSub}>Connect external Model Context Protocol (MCP) servers and custom tools directly to {SITE_NAME}.</p>
          <button type="button" className={styles.secondaryBtn} disabled><WrenchIcon size={15} /><span>Tool marketplace coming soon</span></button>
        </section>
        <section className={styles.card}>
          <h2>Session security</h2>
          <p className={styles.cardSub}>Your session refreshes automatically every 5 minutes when signed in.</p>
          {user ? <button type="button" className={styles.secondaryBtn} onClick={() => void logout()}>Sign out (@{user.username})</button> : <Link href="/auth" className={styles.primaryBtn}>Sign in to {SITE_NAME}</Link>}
        </section>
      </main>
      <footer className={styles.footer}>{SITE_NAME} · {SITE_DOMAIN}</footer>
    </div>
  );
}
