export interface PublicUser {
  id: string;
  email: string;
  username: string | null;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface GoogleAuthResponse {
  user: PublicUser;
  accessToken: string;
  needsUsername: boolean;
}

export interface UsernameCheckResponse {
  username: string;
  available: boolean;
  source: "bloom" | "db" | "invalid";
}

export interface SetUsernameResponse {
  user: PublicUser;
}

export interface ApiErrorPayload {
  error: string;
  message: string;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  skipAuth?: boolean;
  signal?: AbortSignal;
}

export const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;

/** Suggest a sanitized starter username from a user's Google display name or email. */
export function buildSuggestedUsername(displayName: string, email: string): string {
  const base = (displayName || email.split("@")[0] || "user")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 20);
  if (base.length >= 3) return base;
  return `${base}_mcp`.slice(0, 24);
}
