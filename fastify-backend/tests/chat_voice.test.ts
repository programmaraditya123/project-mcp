import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../app.js";

describe("fastify-backend chat & voice proxy routes", () => {
  let app: FastifyInstance | null = null;
  afterEach(async () => { if (app) await app.close(); app = null; vi.unstubAllGlobals(); });

  it("forwards chat send with x-internal-secret and requires auth on conversations", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      conversation_id: "conv-1", intent: "tool_action", skip_llm: true, tokens_used: 0,
      estimated_tokens_saved: 420, provider: "gateway-router",
      assistant_message: { message_id: "m1", content: "Tool matched", created_at: "2026-12-27T00:00:00Z" },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    app = await buildApp({
      environment: "test", enableLogger: false,
      chat: { fastApiBaseUrl: "http://127.0.0.1:8000", internalSecret: "sec-123" },
      voice: { fastApiBaseUrl: "http://127.0.0.1:8000", internalSecret: "sec-123" },
    });

    expect((await app.inject({ method: "POST", url: "/api/v1/chat/send", payload: { message: "   " } })).statusCode).toBe(400);
    const ok = await app.inject({ method: "POST", url: "/api/v1/chat/send", payload: { message: "merge pdf" } });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().skip_llm).toBe(true);
    expect(((fetchMock.mock.calls[0] as [string, RequestInit])[1].headers as Record<string, string>)["x-internal-secret"]).toBe("sec-123");
    expect((await app.inject({ method: "GET", url: "/api/v1/chat/conversations" })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: "/api/v1/voice/enroll", payload: {} })).statusCode).toBe(401);
  }, 15_000);

  it("reuses the exact same user ID on repeat voice login via username or cookie", async () => {
    const users: Record<string, unknown>[] = [];
    const executor = vi.fn(async (sql: string, params: unknown[] = []) => {
      if (sql.includes("LOWER(username) = LOWER($1)")) return users.filter((u) => String(u.username).toLowerCase() === String(params[0]).toLowerCase());
      if (sql.includes("voice_profile_id = $1")) return users.filter((u) => u.voice_profile_id === params[0]);
      if (sql.startsWith("INSERT INTO public.users (username, voice_enabled")) {
        const user = { id: `voice-u-${users.length + 1}`, username: params[0], email: null, display_name: null, avatar_url: null, phone_number: null, phone_country_code: null, phone_verified_at: null, voice_enabled: true, voice_profile_id: params[1], primary_auth_method: "voice", created_at: new Date(), updated_at: new Date() };
        users.push(user);
        return [user];
      }
      return [];
    });
    const redis = { status: "ready", call: vi.fn(async (cmd: string) => (cmd === "BF.EXISTS" ? 0 : 1)), ping: vi.fn(async () => "PONG"), quit: vi.fn(async () => "OK") };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ verified: true, transcript: "emerald orbit harbor signal", passphrase_score: 0.98, speaker_score: 1, provider: "deepgram:nova-3", message: "Voice passphrase verified." }), { status: 200 })));

    app = await buildApp({ environment: "test", enableLogger: false, neondb: { executor }, redis: { client: redis }, voice: { fastApiBaseUrl: "http://127.0.0.1:8000", internalSecret: "sec-123" } });
    const first = await app.inject({ method: "POST", url: "/api/v1/voice/verify", payload: { user_id: "guest", challenge_phrase: "emerald orbit harbor signal", audio_base64: "ZHVtbXk=" } });
    expect(first.statusCode).toBe(200);
    const voiceCookie = first.cookies.find((c) => c.name === "mcp_voice_profile");
    expect(voiceCookie?.httpOnly).toBe(true);
    const second = await app.inject({ method: "POST", url: "/api/v1/voice/verify", cookies: { mcp_voice_profile: voiceCookie!.value }, payload: { user_id: "guest", challenge_phrase: "emerald orbit harbor signal", audio_base64: "ZHVtbXk=" } });
    expect(second.json().user.id).toBe(first.json().user.id);
    expect(users.length).toBe(1);
    expect(second.cookies.find((c) => c.name === "mcp_refresh_token")?.httpOnly).toBe(true);
  }, 15_000);
});
