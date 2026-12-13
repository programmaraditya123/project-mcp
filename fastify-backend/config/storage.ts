import crypto from "node:crypto";
import type { CookieSerializeOptions } from "@fastify/cookie";
import type { AppEnv } from "./env.js";

export const REFRESH_COOKIE_NAME = "mcp_refresh_token";
export const ACCESS_TOKEN_TTL = "15m";
export const REFRESH_TOKEN_DAYS = 7;
export const REFRESH_COOKIE_PATH = "/api/v1/auth";

/** Build HTTP-only cookie options for storing the rotating refresh token. */
export function getRefreshCookieOptions(
  env: Pick<AppEnv, "NODE_ENV">
): CookieSerializeOptions {
  const isProd = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: REFRESH_COOKIE_PATH,
    maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60,
  };
}

/** Build cookie clearing options matching the refresh cookie path. */
export function getClearRefreshCookieOptions(
  env: Pick<AppEnv, "NODE_ENV">
): CookieSerializeOptions {
  const isProd = env.NODE_ENV === "production";
  return { httpOnly: true, secure: isProd, sameSite: isProd ? "none" : "lax", path: REFRESH_COOKIE_PATH };
}

/** Compute expiration timestamp for a newly issued refresh token. */
export function getRefreshExpiresAt(now = Date.now()): Date {
  return new Date(now + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);
}

/** Generate an opaque cryptographically random refresh token string. */
export function generateOpaqueToken(): string {
  return crypto.randomBytes(48).toString("base64url");
}

/** Hash an opaque token with SHA-256 before storing in Neon PostgreSQL. */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
