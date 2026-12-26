"use client";

import { useEffect, useState } from "react";
import { authApi } from "../../lib/authApi";
import type { UsernameCheckResponse } from "../../types/auth";
import { AlertCircleIcon, CheckCircleIcon } from "../ui/Icons";
import styles from "./authComponents.module.scss";

interface UsernameCheckerProps {
  value: string;
  onChange(value: string): void;
}

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{2,29}$/;

/** Optional username field with real-time availability feedback. */
export function UsernameChecker({ value, onChange }: UsernameCheckerProps) {
  const [status, setStatus] = useState<"idle" | "checking" | "invalid" | "error" | "done">("idle");
  const [result, setResult] = useState<UsernameCheckResponse | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const normalized = value.trim().toLowerCase();
    if (!normalized) {
      setStatus("idle"); setResult(null); setMessage("");
      return;
    }
    if (!USERNAME_PATTERN.test(normalized)) {
      setStatus("invalid"); setResult(null);
      setMessage("Use 3–30 lowercase letters, numbers, underscores, or hyphens.");
      return;
    }
    const timer = window.setTimeout(() => {
      setStatus("checking");
      authApi.checkUsername(normalized)
        .then((res) => {
          setResult(res); setStatus("done");
          setMessage(res.available ? "Available — this username can be reserved for you." : "Already taken — please choose another username.");
        })
        .catch((err) => {
          setStatus("error"); setResult(null);
          setMessage(err instanceof Error ? err.message : "Unable to check username availability right now.");
        });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [value]);

  const toneClass = status === "done"
    ? (result?.available ? styles.statusOk : styles.statusBad)
    : (status === "invalid" || status === "error" ? styles.statusBad : styles.statusMuted);

  return (
    <div className={styles.field}>
      <label htmlFor="preferred-username" className={styles.label}>
        Preferred username <span className={styles.hint}>(optional for new accounts)</span>
      </label>
      <div className={styles.inputWrap}>
        <span className={styles.prefix} aria-hidden="true">@</span>
        <input
          id="preferred-username"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="your_handle"
          className={`${styles.input} ${styles.inputWithPrefix}`}
          autoComplete="username"
        />
      </div>
      {status !== "idle" ? (
        <small role="status" data-available={result?.available ?? undefined} className={`${styles.statusRow} ${toneClass}`}>
          {status === "done" && result?.available && <CheckCircleIcon size={14} />}
          {(status === "invalid" || status === "error" || (status === "done" && !result?.available)) && <AlertCircleIcon size={14} />}
          <span>{status === "checking" ? "Checking availability…" : message}</span>
        </small>
      ) : (
        <small className={styles.hint}>Leave blank and we will create a unique username for you automatically.</small>
      )}
    </div>
  );
}
