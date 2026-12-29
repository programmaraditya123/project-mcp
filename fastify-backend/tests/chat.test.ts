import { afterEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../app.js";

describe("fastify-backend chat proxy routes", () => {
  let app: FastifyInstance | null = null;
  afterEach(async () => {
    if (app) await app.close();
    app = null;
    vi.unstubAllGlobals();
  });

  it("forwards chat send with x-internal-secret and rejects blank messages", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      conversation_id: "conv-1",
      intent: "tool_action",
      skip_llm: true,
      tokens_used: 0,
      estimated_tokens_saved: 420,
      provider: "gateway-router",
      assistant_message: { message_id: "m1", content: "Tool matched", created_at: "2026-12-27T00:00:00Z" },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    app = await buildApp({
      environment: "test",
      enableLogger: false,
      chat: { fastApiBaseUrl: "http://127.0.0.1:8000", internalSecret: "sec-123" },
    });

    expect((await app.inject({ method: "POST", url: "/api/v1/chat/send", payload: { message: "   " } })).statusCode).toBe(400);
    const ok = await app.inject({ method: "POST", url: "/api/v1/chat/send", payload: { message: "merge pdf" } });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().skip_llm).toBe(true);
    const headers = (fetchMock.mock.calls[0] as [string, RequestInit])[1].headers as Record<string, string>;
    expect(headers["x-internal-secret"]).toBe("sec-123");
  }, 15_000);

  it("requires auth on conversation history and proxies tools listing", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify([{ id: "pdf.merge" }]), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    app = await buildApp({
      environment: "test",
      enableLogger: false,
      chat: { fastApiBaseUrl: "http://127.0.0.1:8000", internalSecret: "sec-123" },
    });

    expect((await app.inject({ method: "GET", url: "/api/v1/chat/conversations" })).statusCode).toBe(401);
    expect((await app.inject({ method: "GET", url: "/api/v1/chat/conversations/c1/messages" })).statusCode).toBe(401);
    const tools = await app.inject({ method: "GET", url: "/api/v1/chat/tools" });
    expect(tools.statusCode).toBe(200);
    expect(tools.json()).toEqual([{ id: "pdf.merge" }]);
  }, 15_000);
});
