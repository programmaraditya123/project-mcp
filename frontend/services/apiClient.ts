import { useAuthStore } from "@/stores/authStore";
import type { ApiErrorPayload, ApiRequestOptions, GoogleAuthResponse } from "@/types/auth.types";

/** Resolve same-origin proxy base in browser to avoid cross-origin gateway preflights. */
function resolveApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    return "/api/v1";
  }
  const configured =
    process.env.MCP_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://127.0.0.1:4000/api/v1";
  const trimmed = configured.replace(/\/+$/, "");
  return trimmed.endsWith("/api/v1") ? trimmed : `${trimmed}/api/v1`;
}

export const API_BASE_URL = resolveApiBaseUrl();

let refreshInFlight: Promise<string | null> | null = null;

/** Refresh access token using the HTTP-only cookie with single-flight deduplication. */
async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, { method: "POST", credentials: "include" });
      if (!res.ok) {
        useAuthStore.getState().clearSession();
        return null;
      }
      const data = (await res.json()) as GoogleAuthResponse;
      useAuthStore.getState().setSession(data);
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

/** Parse error body cleanly for thrown API errors. */
async function extractErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as Partial<ApiErrorPayload>;
    return body.message || `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

/** Perform an authenticated JSON request against fastify-backend. */
export async function apiRequest<T>(path: string, opts: ApiRequestOptions = {}): Promise<T> {
  const { method = "GET", body, skipAuth = false, signal } = opts;
  const runFetch = async (token: string | null) =>
    fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include",
      signal,
      headers: {
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...(!skipAuth && token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let res = await runFetch(useAuthStore.getState().accessToken);
  if (res.status === 401 && !skipAuth) {
    const nextToken = await refreshAccessToken();
    if (nextToken) res = await runFetch(nextToken);
  }
  if (!res.ok) throw new Error(await extractErrorMessage(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
