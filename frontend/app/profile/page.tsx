"use client";

import Link from "next/link";
import { AccountTopbar } from "../../components/account/AccountTopbar";
import { FUTURE_PROFILE_FIELDS } from "../../components/account/accountConfig";
import styles from "../../components/account/account.module.scss";
import { SITE_DOMAIN, SITE_NAME } from "../../components/chat/chatTypes";
import { useAuth } from "../../hooks/useAuth";

const formatDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
};

export default function ProfilePage() {
  const { user, isLoading, lastRefreshedAt } = useAuth();
  const initials = user ? (user.displayName ?? user.username).slice(0, 2).toUpperCase() : "TI";

  return (
    <div className={styles.shell}>
      <AccountTopbar active="profile" />
      <main className={styles.main}>
        <div className={styles.pageHeader}><h1>Profile</h1><p>View your {SITE_NAME} identity and upcoming personal details.</p></div>
        {isLoading ? (
          <section className={styles.card}>Loading your profile…</section>
        ) : !user ? (
          <section className={styles.card}>
            <h2>You are not signed in</h2>
            <p className={styles.cardSub}>Sign in to view your username, linked identities, and session details.</p>
            <Link href="/auth" className={styles.primaryBtn}>Sign in to {SITE_NAME}</Link>
          </section>
        ) : (
          <>
            <section className={styles.card}>
              <div className={styles.profileBanner}>
                <div className={styles.identityRow}>
                  <div className={styles.avatar} aria-hidden="true">{initials}</div>
                  <div><h2 className={styles.identityName}>{user.displayName ?? `@${user.username}`}</h2><p className={styles.identitySub}>@{user.username} · {user.primaryAuthMethod} sign-in</p></div>
                </div>
                <Link href="/settings" className={styles.secondaryBtn}>Manage permissions</Link>
              </div>
            </section>
            <section className={styles.card}>
              <h2>Identity details</h2>
              <p className={styles.cardSub}>Your core account information synced with your active session.</p>
              <dl className={styles.grid}>
                <div className={styles.fieldBox}><dt>Username</dt><dd>@{user.username}</dd></div>
                <div className={styles.fieldBox}><dt>Email address</dt><dd>{user.email ?? "Not linked"}</dd></div>
                <div className={styles.fieldBox}><dt>Phone number</dt><dd>{user.phoneNumber ? `${user.phoneNumber} (${user.phoneCountryCode})` : "Not linked"}</dd></div>
                <div className={styles.fieldBox}><dt>Member since</dt><dd>{formatDate(user.createdAt)}</dd></div>
                <div className={styles.fieldBox}><dt>Last token refresh</dt><dd>{lastRefreshedAt ? new Date(lastRefreshedAt).toLocaleTimeString() : "Automatic every 5 min"}</dd></div>
                <div className={styles.fieldBox}><dt>Voice authentication</dt><dd>{user.voiceEnabled ? "Enrolled" : "Coming soon"}</dd></div>
              </dl>
            </section>
            <section className={styles.card}>
              <h2>Additional profile fields</h2>
              <p className={styles.cardSub}>More customizable fields will appear here as we expand {SITE_NAME} profiles.</p>
              <dl className={styles.grid}>
                {FUTURE_PROFILE_FIELDS.map((field) => (
                  <div key={field.key} className={styles.fieldBox}><dt><span>{field.label}</span><span className={styles.badge}>{field.status}</span></dt><dd>{field.placeholder}</dd></div>
                ))}
              </dl>
            </section>
          </>
        )}
      </main>
      <footer className={styles.footer}>{SITE_NAME} · {SITE_DOMAIN}</footer>
    </div>
  );
}
