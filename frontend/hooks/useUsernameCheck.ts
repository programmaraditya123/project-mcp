"use client";

import { useEffect, useState } from "react";
import { checkUsernameAvailability } from "@/services/authService";
import { USERNAME_PATTERN } from "@/types/auth.types";

export type UsernameAvailabilityStatus = "idle" | "invalid" | "checking" | "available" | "taken";

export interface UseUsernameCheckState {
  status: UsernameAvailabilityStatus;
  source: "bloom" | "db" | "invalid" | null;
  message: string;
}

interface CheckedResult extends UseUsernameCheckState {
  checkedFor: string;
}

/** Debounced live duplicate-username check backed by RedisBloom + Neon PostgreSQL. */
export function useUsernameCheck(rawUsername: string): UseUsernameCheckState {
  const normalized = rawUsername.trim().toLowerCase();
  const isValidFormat = USERNAME_PATTERN.test(normalized);
  const [result, setResult] = useState<CheckedResult>({
    checkedFor: "",
    status: "idle",
    source: null,
    message: "",
  });

  useEffect(() => {
    if (!normalized || !isValidFormat) return;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const res = await checkUsernameAvailability(normalized, controller.signal);
        if (controller.signal.aborted) return;
        setResult({
          checkedFor: normalized,
          status: res.available ? "available" : "taken",
          source: res.source,
          message: res.available
            ? `@${res.username} is available (${res.source})`
            : `@${res.username} is already taken`,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        setResult({
          checkedFor: normalized,
          status: "invalid",
          source: null,
          message: err instanceof Error ? err.message : "Could not check username",
        });
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [normalized, isValidFormat]);

  if (!normalized) return { status: "idle", source: null, message: "" };
  if (!isValidFormat) {
    return {
      status: "invalid",
      source: "invalid",
      message: "Use 3-24 lowercase letters, numbers, or underscores.",
    };
  }
  if (result.checkedFor !== normalized) {
    return { status: "checking", source: null, message: "Checking availability..." };
  }
  return { status: result.status, source: result.source, message: result.message };
}
