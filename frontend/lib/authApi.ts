import type {
  AuthErrorPayload,
  AuthSessionResponse,
  AuthUser,
  PhoneSendResponse,
  SupportedPhoneCountry,
  UsernameCheckResponse,
} from "../types/auth";

const AUTH_BASE = "/api/v1/auth";

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${AUTH_BASE}${path}`, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });
  const data = (await response.json().catch(() => ({}))) as T & AuthErrorPayload;
  if (!response.ok) {
    throw new Error(data.message ?? `Request failed (${response.status})`);
  }
  return data;
}

export const authApi = {
  checkUsername(username: string): Promise<UsernameCheckResponse> {
    const query = encodeURIComponent(username.trim().toLowerCase());
    return requestJson<UsernameCheckResponse>(`/username/check?username=${query}`);
  },
  loginWithGoogle(idToken: string, username?: string): Promise<AuthSessionResponse> {
    return requestJson<AuthSessionResponse>("/google", {
      method: "POST",
      body: JSON.stringify({ idToken, username: username || undefined }),
    });
  },
  sendPhoneCode(country: SupportedPhoneCountry, phoneNumber: string): Promise<PhoneSendResponse> {
    return requestJson<PhoneSendResponse>("/phone/send", {
      method: "POST",
      body: JSON.stringify({ country, phoneNumber }),
    });
  },
  verifyPhoneCode(input: {
    requestId: string;
    code: string;
    country: SupportedPhoneCountry;
    phoneNumber: string;
    username?: string;
  }): Promise<AuthSessionResponse> {
    return requestJson<AuthSessionResponse>("/phone/verify", {
      method: "POST",
      body: JSON.stringify({ ...input, username: input.username || undefined }),
    });
  },
  refreshSession(): Promise<AuthSessionResponse> {
    return requestJson<AuthSessionResponse>("/refresh", { method: "POST" });
  },
  logout(): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>("/logout", { method: "POST" });
  },
  getMe(accessToken: string): Promise<{ user: AuthUser }> {
    return requestJson<{ user: AuthUser }>("/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },
};
