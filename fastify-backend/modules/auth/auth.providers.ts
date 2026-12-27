import { OAuth2Client } from "google-auth-library";

export interface VerifiedGoogleProfile {
  sub: string;
  email: string;
  name: string | null;
  picture: string | null;
}

export interface TelegramSendResult {
  requestId: string;
  expiresInSeconds: number;
}

export interface AuthProviderClients {
  verifyGoogleIdToken(idToken: string): Promise<VerifiedGoogleProfile>;
  sendTelegramOtp(phoneNumber: string): Promise<TelegramSendResult>;
  verifyTelegramOtp(requestId: string, code: string): Promise<boolean>;
}

const DEFAULT_TG_BASE = "https://gatewayapi.telegram.org";
const REQUEST_TIMEOUT_MS = 10_000;
const httpErr = (msg: string, statusCode: number, code: string) =>
  Object.assign(new Error(msg), { statusCode, code });

export function maskPhoneNumber(e164: string): string {
  return e164.length <= 6 ? e164 : `${e164.slice(0, 3)}****${e164.slice(-4)}`;
}

async function callTelegramGateway(
  method: "sendVerificationMessage" | "checkVerificationStatus",
  body: Record<string, unknown>,
  token: string,
  baseUrl: string,
): Promise<Record<string, unknown>> {
  const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const payload = (await response.json()) as { ok?: boolean; result?: Record<string, unknown>; error?: string };
  if (!response.ok || !payload.ok || !payload.result) {
    throw httpErr(payload.error ?? "Telegram Gateway verification failed", 502, "TELEGRAM_GATEWAY_ERROR");
  }
  return payload.result;
}

function getTelegramConfig() {
  const token = process.env.TELEGRAM_GATEWAY_TOKEN?.trim();
  if (!token) throw httpErr("TELEGRAM_GATEWAY_TOKEN is not configured", 503, "TELEGRAM_NOT_CONFIGURED");
  const baseUrl = process.env.TELEGRAM_GATEWAY_BASE_URL?.trim() || DEFAULT_TG_BASE;
  const otpTtl = Number(process.env.TELEGRAM_OTP_TTL_SECONDS || 300);
  return { token, baseUrl, otpTtl: Number.isFinite(otpTtl) && otpTtl >= 30 ? otpTtl : 300 };
}

export function createDefaultAuthProviders(): AuthProviderClients {
  return {
    async verifyGoogleIdToken(idToken) {
      const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
      if (!clientId) throw httpErr("GOOGLE_CLIENT_ID is not configured", 503, "GOOGLE_NOT_CONFIGURED");
      const ticket = await new OAuth2Client(clientId).verifyIdToken({ idToken, audience: clientId });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email) throw httpErr("Invalid Google ID token payload", 401, "INVALID_GOOGLE_TOKEN");
      return { sub: payload.sub, email: payload.email, name: payload.name ?? null, picture: payload.picture ?? null };
    },
    async sendTelegramOtp(phoneNumber) {
      const { token, baseUrl, otpTtl } = getTelegramConfig();
      const result = await callTelegramGateway("sendVerificationMessage", { phone_number: phoneNumber, code_length: 6, ttl: otpTtl }, token, baseUrl);
      return { requestId: String(result.request_id), expiresInSeconds: otpTtl };
    },
    async verifyTelegramOtp(requestId, code) {
      const { token, baseUrl } = getTelegramConfig();
      const result = await callTelegramGateway("checkVerificationStatus", { request_id: requestId, code }, token, baseUrl);
      return (result.verification_status as { status?: string } | undefined)?.status === "code_valid";
    },
  };
}
