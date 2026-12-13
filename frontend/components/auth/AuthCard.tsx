"use client";

import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { AlertCircleIcon, ShieldIcon } from "@/components/icons/StatusIcons";
import styles from "./AuthCard.module.scss";

export interface AuthCardProps {
  isLoading: boolean;
  error: string | null;
  onGoogleCredential: (credential: string) => Promise<unknown>;
}

/** Gemini/Claude/ChatGPT-inspired Google-only authentication card. */
export function AuthCard({ isLoading, error, onGoogleCredential }: AuthCardProps) {
  return (
    <section className={styles.card} aria-label="Sign in to Project-MCP">
      <div className={styles.brandBadge}>
        <SparkleIcon size={28} />
      </div>

      <h1 className={styles.heading}>Welcome to Project-MCP</h1>
      <p className={styles.description}>
        Sign in with your Google account to connect MCP tools, stream AI responses, and
        keep your conversations synced.
      </p>

      {error && (
        <div className={styles.errorBanner} role="alert">
          <AlertCircleIcon size={17} />
          <span>{error}</span>
        </div>
      )}

      <GoogleSignInButton onCredential={onGoogleCredential} isLoading={isLoading} />

      <div className={styles.footerNote}>
        <ShieldIcon size={15} />
        <span>Google OAuth 2.0 verified • Neon PostgreSQL &amp; RedisBloom</span>
      </div>
    </section>
  );
}
