import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../app.js";

function createInMemoryStores() {
  const bloomSet = new Set<string>();
  const users: Record<string, unknown>[] = [];
  const sessions: Record<string, unknown>[] = [];
  const executor = vi.fn(async (sql: string, params: unknown[] = []) => {
    if (sql.includes("WHERE google_sub")) return users.filter((u) => u.google_sub === params[0]);
    if (sql.includes("WHERE id =")) return users.filter((u) => u.id === params[0]);
    if (sql.includes("LOWER(username)")) return users.filter((u) => String(u.username).toLowerCase() === String(params[0]).toLowerCase());
    if (sql.startsWith("INSERT INTO public.users (username, email")) {
      const user = { id: `user-${users.length + 1}`, username: params[0], email: params[1], google_sub: params[2], display_name: params[3], avatar_url: params[4], phone_number: null, phone_country_code: null, phone_verified_at: null, voice_enabled: false, voice_profile_id: null, primary_auth_method: "google", created_at: new Date(), updated_at: new Date() };
      users.push(user);
      return [user];
    }
    if (sql.startsWith("INSERT INTO public.sessions")) {
      sessions.push({ id: params[0], user_id: params[1], refresh_token_hash: params[2], auth_method: params[3], expires_at: new Date(String(params[6])), revoked_at: null });
      return [];
    }
    if (sql.includes("FROM public.sessions")) return sessions.filter((s) => s.refresh_token_hash === params[0] && s.revoked_at === null);
    if (sql.startsWith("UPDATE public.sessions SET refresh_token_hash")) {
      const s = sessions.find((row) => row.id === params[0]);
      if (s) s.refresh_token_hash = params[1];
      return [];
    }
    if (sql.startsWith("UPDATE public.sessions SET revoked_at")) {
      const s = sessions.find((row) => row.refresh_token_hash === params[0]);
      if (s) s.revoked_at = new Date();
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
  return { executor, redis };
}

describe("auth google, bloom username, refresh & logout", () => {
  let app: FastifyInstance | null = null;
  afterEach(async () => { if (app) await app.close(); app = null; });

  it("checks username via bloom fast-path then confirms duplicate via neon", async () => {
    const stores = createInMemoryStores();
    app = await buildApp({
      environment: "test",
      enableLogger: false,
      neondb: { executor: stores.executor },
      redis: { client: stores.redis },
      auth: { providers: { verifyGoogleIdToken: vi.fn().mockResolvedValue({ sub: "g-123", email: "alice@example.com", name: "Alice", picture: null }), sendTelegramOtp: vi.fn(), verifyTelegramOtp: vi.fn() } },
    });

    const freeCheck = await app.inject({ method: "GET", url: "/api/v1/auth/username/check?username=alice_dev" });
    expect(freeCheck.json()).toEqual({ username: "alice_dev", available: true, source: "bloom" });

    const loginRes = await app.inject({ method: "POST", url: "/api/v1/auth/google", payload: { idToken: "x".repeat(32), username: "alice_dev" } });
    expect(loginRes.statusCode).toBe(200);
    const body = loginRes.json() as { accessToken: string; refreshAfter: number; user: { username: string } };
    expect(body.refreshAfter).toBe(300);
    expect(body.user.username).toBe("alice_dev");
    const cookie = loginRes.cookies.find((c) => c.name === "mcp_refresh_token");
    expect(cookie?.httpOnly).toBe(true);

    const takenCheck = await app.inject({ method: "GET", url: "/api/v1/auth/username/check?username=alice_dev" });
    expect(takenCheck.json()).toEqual({ username: "alice_dev", available: false, source: "neon" });
    expect((await app.inject({ method: "GET", url: "/api/v1/auth/me", headers: { authorization: `Bearer ${body.accessToken}` } })).statusCode).toBe(200);
    const refreshRes = await app.inject({ method: "POST", url: "/api/v1/auth/refresh", cookies: { mcp_refresh_token: cookie!.value } });
    expect(refreshRes.statusCode).toBe(200);
    expect((await app.inject({ method: "POST", url: "/api/v1/auth/logout", cookies: { mcp_refresh_token: refreshRes.cookies[0].value } })).statusCode).toBe(200);
  }, 15_000);
});
