"use client";

import { useState } from "react";
import Link from "next/link";
import { AuthStatusPanel } from "../../components/auth/AuthStatusPanel";
import { GoogleSignInButton } from "../../components/auth/GoogleSignInButton";
import { PhoneAuthForm } from "../../components/auth/PhoneAuthForm";
import { UsernameChecker } from "../../components/auth/UsernameChecker";
import { SITE_DOMAIN, SITE_NAME } from "../../components/chat/chatTypes";
import { ArrowLeftIcon } from "../../components/ui/ChatIcons";
import { AlertCircleIcon, BrandLogo, MicIcon, PhoneIcon, RefreshIcon, ShieldIcon } from "../../components/ui/Icons";
import { useAuth } from "../../hooks/useAuth";
import styles from "./auth.module.scss";

type AuthTab = "google" | "phone";

export default function AuthPage() {
  const { user, isLoading, lastRefreshedAt, nextRefreshAt, loginWithGoogle, verifyPhoneCode, refreshNow, logout } = useAuth();
  const [tab, setTab] = useState<AuthTab>("google");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <Link href="/" className={styles.brand}><BrandLogo size={28} /><span>{SITE_NAME}</span></Link>
        <Link href="/" className={styles.backLink}><ArrowLeftIcon size={14} /><span>Back to chat</span></Link>
      </header>
      <main className={styles.page}>
        {isLoading ? (
          <div className={`${styles.card} ${styles.loadingCard}`}>Checking your active session…</div>
        ) : user ? (
          <div className={`${styles.card} ${styles.dashboardWrap}`}>
            <AuthStatusPanel user={user} lastRefreshedAt={lastRefreshedAt} nextRefreshAt={nextRefreshAt} onRefresh={refreshNow} onLogout={logout} />
          </div>
        ) : (
          <div className={styles.split}>
            <section className={styles.intro} aria-labelledby="auth-intro-title">
              <span className={styles.domainBadge}>{SITE_DOMAIN}</span>
              <h1 id="auth-intro-title">Sign in to {SITE_NAME}</h1>
              <p>Access your AI chat workspace securely with Google or a verified mobile number. New accounts are created automatically.</p>
              <ul className={styles.trustList}>
                <li className={styles.trustItem}><span className={styles.trustIcon}><ShieldIcon size={17} /></span><div><strong>Unique username protection</strong><span>Usernames are verified instantly to prevent duplicate accounts.</span></div></li>
                <li className={styles.trustItem}><span className={styles.trustIcon}><PhoneIcon size={17} /></span><div><strong>Telegram phone verification</strong><span>Passwordless sign-in supported for India (+91), United States (+1), and Canada (+1).</span></div></li>
                <li className={styles.trustItem}><span className={styles.trustIcon}><RefreshIcon size={16} /></span><div><strong>Automatic 5-minute renewal</strong><span>Your session refreshes quietly every five minutes while you stay signed in.</span></div></li>
              </ul>
            </section>
            <section className={styles.card} aria-label="Authentication form">
              <div className={styles.cardHeader}>
                <h2>Welcome to {SITE_NAME}</h2>
                <p>Choose your preferred sign-in method to continue.</p>
              </div>
              {error && <div role="alert" className={styles.alert}><AlertCircleIcon size={16} /><span>{error}</span></div>}
              <UsernameChecker value={username} onChange={setUsername} />
              <div className={styles.tabs} role="tablist" aria-label="Sign-in methods">
                <button type="button" role="tab" aria-selected={tab === "google"} onClick={() => { setTab("google"); setError(null); }} className={`${styles.tab} ${tab === "google" ? styles.tabActive : ""}`}>Google</button>
                <button type="button" role="tab" aria-selected={tab === "phone"} onClick={() => { setTab("phone"); setError(null); }} className={`${styles.tab} ${tab === "phone" ? styles.tabActive : ""}`}>Phone (Telegram)</button>
              </div>
              {tab === "google" ? (
                <GoogleSignInButton onCredential={(idToken) => loginWithGoogle(idToken, username || undefined)} onError={(msg) => setError(msg || null)} />
              ) : (
                <PhoneAuthForm username={username} onVerified={verifyPhoneCode} onError={(msg) => setError(msg || null)} />
              )}
              <div className={styles.voiceCard}>
                <div className={styles.voiceMeta}>
                  <span className={styles.trustIcon}><MicIcon size={16} /></span>
                  <div><strong>Voice sign-in</strong><span>Hands-free voice verification is prepared and launching soon.</span></div>
                </div>
                <span className={styles.soonBadge}>Coming soon</span>
              </div>
            </section>
          </div>
        )}
      </main>
      <footer className={styles.footer}>{SITE_NAME} · Hosted at {SITE_DOMAIN}</footer>
    </div>
  );
}
