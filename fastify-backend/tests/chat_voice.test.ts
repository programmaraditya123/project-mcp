import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../app.js";

describe("fastify-backend chat & voice proxy routes", () => {
  let app: FastifyInstance | null = null;

  afterEach(async () => {
    if (app) await app.close();
    app = null;
    vi.unstubAllGlobals();
  });

  it("forwards chat send with x-internal-secret and requires auth on conversations", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      conversation_id: "conv-1", intent: "tool_action", skip_llm: true, tokens_used: 0,
      estimated_tokens_saved: 420, provider: "gateway-router",
      assistant_message: { message_id: "m1", content: "Tool matched", created_at: "2026-12-27T00:00:00Z" },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    app = await buildApp({
      environment: "test",
      enableLogger: false,
      chat: { fastApiBaseUrl: "http://127.0.0.1:8000", internalSecret: "sec-123" },
      voice: { fastApiBaseUrl: "http://127.0.0.1:8000", internalSecret: "sec-123" },
    });

    const bad = await app.inject({ method: "POST", url: "/api/v1/chat/send", payload: { message: "   " } });
    expect(bad.statusCode).toBe(400);

    const ok = await app.inject({ method: "POST", url: "/api/v1/chat/send", payload: { message: "merge pdf" } });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().skip_llm).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["x-internal-secret"]).toBe("sec-123");

    const unauthConvs = await app.inject({ method: "GET", url: "/api/v1/chat/conversations" });
    expect(unauthConvs.statusCode).toBe(401);

    const unauthEnroll = await app.inject({ method: "POST", url: "/api/v1/voice/enroll", payload: {} });
    expect(unauthEnroll.statusCode).toBe(401);
  }, 15_000);
});
