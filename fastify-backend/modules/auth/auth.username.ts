import crypto from "node:crypto";
import type { BloomService } from "../../plugins/bloom.js";
import type { UsernameCheckResponse } from "./auth.types.js";

export interface UsernameRepoCheck {
  usernameExists(username: string): Promise<boolean>;
}

const SANITIZE_REGEX = /[^a-z0-9_-]/g;

export function sanitizeUsernameBase(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(SANITIZE_REGEX, "")
    .replace(/^[^a-z0-9]+/, "");
  return (cleaned || "user").slice(0, 22);
}

export function createUsernameHelper(bloom: BloomService, userRepo: UsernameRepoCheck) {
  async function checkAvailability(username: string): Promise<UsernameCheckResponse> {
    const normalized = username.trim().toLowerCase();
    const mightExist = await bloom.mightExist(normalized);

    if (mightExist === false) {
      return { username: normalized, available: true, source: "bloom" };
    }

    const existsInDb = await userRepo.usernameExists(normalized);
    return { username: normalized, available: !existsInDb, source: "neon" };
  }

  async function resolveUniqueUsername(
    preferred: string | undefined,
    fallbackSeed: string,
  ): Promise<string> {
    if (preferred) {
      const check = await checkAvailability(preferred);
      if (!check.available) {
        throw Object.assign(new Error("Username is already taken"), {
          statusCode: 409,
          code: "USERNAME_TAKEN",
        });
      }
      return check.username;
    }

    const base = sanitizeUsernameBase(fallbackSeed);
    const baseCandidate = base.length >= 3 ? base : `${base}${crypto.randomInt(100, 999)}`;
    const firstCheck = await checkAvailability(baseCandidate);
    if (firstCheck.available) return firstCheck.username;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const suffix = crypto.randomBytes(2).toString("hex");
      const candidate = `${base.slice(0, 25)}_${suffix}`;
      const check = await checkAvailability(candidate);
      if (check.available) return check.username;
    }
    return `u_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  }

  return { checkAvailability, resolveUniqueUsername };
}
