"use client";

import { useState, type FormEvent } from "react";
import { AlertCircleIcon, CheckCircleIcon } from "@/components/icons/StatusIcons";
import { useUsernameCheck } from "@/hooks/useUsernameCheck";
import { buildSuggestedUsername, type PublicUser } from "@/types/auth.types";
import styles from "./UsernameSetupModal.module.scss";

export interface UsernameSetupModalProps {
  user: PublicUser;
  isLoading: boolean;
  apiError: string | null;
  onSubmit: (username: string) => Promise<PublicUser | null>;
}

/** Onboarding modal for first-time Google users to claim a Bloom-checked @username. */
export function UsernameSetupModal({
  user,
  isLoading,
  apiError,
  onSubmit,
}: UsernameSetupModalProps) {
  const [username, setUsername] = useState(() =>
    buildSuggestedUsername(user.displayName, user.email)
  );
  const check = useUsernameCheck(username);
  const canSubmit = check.status === "available" && !isLoading;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    await onSubmit(username.trim().toLowerCase());
  };

  const statusClass =
    check.status === "available"
      ? styles.available
      : check.status === "taken" || check.status === "invalid"
        ? styles.taken
        : styles.neutral;

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true">
      <form className={styles.modal} onSubmit={handleSubmit}>
        <h2 className={styles.title}>Choose your @username</h2>
        <p className={styles.subtitle}>
          Welcome, {user.displayName}. Pick a unique handle — checked instantly with
          RedisBloom and saved to Neon PostgreSQL.
        </p>

        <div className={styles.inputGroup}>
          <span className={styles.prefix}>@</span>
          <input
            className={styles.input}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="your_handle"
            autoFocus
            maxLength={24}
          />
        </div>

        <div className={`${styles.statusRow} ${statusClass}`}>
          {check.status === "available" && <CheckCircleIcon size={16} />}
          {(check.status === "taken" || check.status === "invalid") && (
            <AlertCircleIcon size={16} />
          )}
          <span>{apiError || check.message}</span>
        </div>

        <button className={styles.submitBtn} type="submit" disabled={!canSubmit}>
          {isLoading ? "Saving handle..." : "Continue to Project-MCP"}
        </button>
      </form>
    </div>
  );
}
