import { apiRequest } from "@/services/apiClient";
import type {
  GoogleAuthResponse,
  PublicUser,
  SetUsernameResponse,
  UsernameCheckResponse,
} from "@/types/auth.types";

/** Exchange a Google Identity Services ID token for a Fastify JWT session. */
export async function signInWithGoogle(credential: string): Promise<GoogleAuthResponse> {
  return apiRequest<GoogleAuthResponse>("/auth/google", {
    method: "POST",
    body: { credential },
    skipAuth: true,
  });
}

/** Query RedisBloom + Neon PostgreSQL for live username availability. */
export async function checkUsernameAvailability(
  username: string,
  signal?: AbortSignal
): Promise<UsernameCheckResponse> {
  const encoded = encodeURIComponent(username.trim().toLowerCase());
  return apiRequest<UsernameCheckResponse>(`/auth/check-username?username=${encoded}`, {
    method: "GET",
    skipAuth: true,
    signal,
  });
}

/** Claim a unique username for the authenticated Google user. */
export async function claimUsername(username: string): Promise<PublicUser> {
  const data = await apiRequest<SetUsernameResponse>("/auth/username", {
    method: "POST",
    body: { username },
  });
  return data.user;
}

/** Attempt silent session restoration using the HTTP-only refresh cookie. */
export async function refreshSession(): Promise<GoogleAuthResponse> {
  return apiRequest<GoogleAuthResponse>("/auth/refresh", {
    method: "POST",
    skipAuth: true,
  });
}

/** Fetch the current authenticated user's profile. */
export async function fetchCurrentUser(): Promise<PublicUser> {
  const data = await apiRequest<{ user: PublicUser }>("/auth/me", { method: "GET" });
  return data.user;
}

/** Revoke refresh cookie and log the user out. */
export async function logoutSession(): Promise<void> {
  await apiRequest<void>("/auth/logout", {
    method: "POST",
    skipAuth: true,
  });
}
