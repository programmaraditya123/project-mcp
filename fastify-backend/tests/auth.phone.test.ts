import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../app.js";

function createPhoneTestHarness() {
  const users: Record<string, unknown>[] = [];
  const sessions: Record<string, unknown>[] = [];
  const bloomSet = new Set<string>();

  const executor = vi.fn(async (sql: string, params: unknown[] = []) => {
    if (sql.includes("FROM public.users WHERE phone_number")) return users.filter((u) => u.phone_number === params[0]);
    if (sql.includes("FROM public.users WHERE LOWER(username)")) return users.filter((u) => u.username === params[0]);
    if (sql.startsWith("INSERT INTO public.users (username, phone_number")) {
      const user = { id: `u-${users.length + 1}`, username: params[0], email: null, display_name: null, avatar_url: null, phone_number: params[1], phone_country_code: params[2], phone_verified_at: new Date(), voice_enabled: false, voice_profile_id: null, primary_auth_method: "phone", created_at: new Date(), updated_at: new Date() };
      users.push(user);
      return [user];
    }
    if (sql.startsWith("INSERT INTO public.sessions")) {
      sessions.push({ id: params[0], user_id: params[1], refresh_token_hash: params[2] });
      return [];
    }
    return [];
  });

  const redis = {
    status: "ready",
    call: vi.fn(async (cmd: string, _key: string, val?: string | number) => {
      if (cmd === "BF.EXISTS") return bloomSet.has(String(val)) ? 1 : 0;
      if (cmd === "BF.ADD") { bloomSet.add(String(val)); return 1; }
      return "OK";
    }),
    ping: vi.fn(async () => "PONG"),
    quit: vi.fn(async () => "OK"),
  };

  const providers = {
    verifyGoogleIdToken: vi.fn(),
    sendTelegramOtp: vi.fn(async () => ({ requestId: "tg-req-001", expiresInSeconds: 300 })),
    verifyTelegramOtp: vi.fn(async (_reqId: string, code: string) => code === "123456"),
  };

  return { executor, redis, providers };
}

describe("telegram phone auth (IN, US, CA) & voice placeholder", () => {
  let app: FastifyInstance | null = null;
  afterEach(async () => { if (app) await app.close(); app = null; });

  it("lists IN, US, and CA and rejects unsupported country codes", async () => {
    const h = createPhoneTestHarness();
    app = await buildApp({ environment: "test", enableLogger: false, neondb: { executor: h.executor }, redis: { client: h.redis }, auth: { providers: h.providers } });

    const countriesRes = await app.inject({ method: "GET", url: "/api/v1/auth/countries" });
    expect(countriesRes.statusCode).toBe(200);
    expect(countriesRes.json().countries.map((c: { code: string }) => c.code)).toEqual(["IN", "US", "CA"]);

    const badCountry = await app.inject({ method: "POST", url: "/api/v1/auth/phone/send", payload: { country: "GB", phoneNumber: "7700900077" } });
    expect(badCountry.statusCode).toBe(400);
  }, 15_000);

  it("sends and verifies Telegram OTP for India and rejects wrong codes", async () => {
    const h = createPhoneTestHarness();
    app = await buildApp({ environment: "test", enableLogger: false, neondb: { executor: h.executor }, redis: { client: h.redis }, auth: { providers: h.providers } });

    const sendRes = await app.inject({ method: "POST", url: "/api/v1/auth/phone/send", payload: { country: "IN", phoneNumber: "9876543210" } });
    expect(sendRes.statusCode).toBe(200);
    expect(h.providers.sendTelegramOtp).toHaveBeenCalledWith("+919876543210");

    const badOtp = await app.inject({ method: "POST", url: "/api/v1/auth/phone/verify", payload: { requestId: "tg-req-001", code: "000000", country: "IN", phoneNumber: "9876543210" } });
    expect(badOtp.statusCode).toBe(401);

    const okOtp = await app.inject({ method: "POST", url: "/api/v1/auth/phone/verify", payload: { requestId: "tg-req-001", code: "123456", country: "IN", phoneNumber: "9876543210", username: "raj_in" } });
    expect(okOtp.statusCode).toBe(200);
    expect(okOtp.json().user.phoneNumber).toBe("+919876543210");

    const voiceRes = await app.inject({ method: "GET", url: "/api/v1/auth/voice/status" });
    expect(voiceRes.statusCode).toBe(501);
  });
});
