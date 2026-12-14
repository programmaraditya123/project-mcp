import { describe, expect, it, vi } from "vitest";
import { buildApp } from "../../app.js";
import type { DatabaseClient } from "../../config/db.js";
import type { AppEnv } from "../../config/env.js";
import type { RedisClient } from "../../config/redis.js";
import { chatRoutes } from "../../modules/chat/chat.routes.js";

const testEnv: AppEnv = {
  PORT: 4000, NODE_ENV: "test", FRONTEND_ORIGIN: "https://mcps.vidorahub.com",
  DATABASE_URL: "postgresql://test:test@localhost/test", REDIS_URL: "redis://localhost:6379",
  GOOGLE_CLIENT_ID: "test-google-client-id", JWT_ACCESS_SECRET: "test-access-secret-123456",
  JWT_REFRESH_SECRET: "test-refresh-secret-123456", FASTAPI_URL: "http://localhost:8000",
  GO_LOG_URL: "http://localhost:8080", INTERNAL_SERVICE_SECRET: "test-internal-secret",
};

function mockDeps() {
  const db = { pool: {} as DatabaseClient["pool"], close: vi.fn(), query: vi.fn().mockResolvedValue([]) } as unknown as DatabaseClient;
  const redis = { ping: vi.fn().mockResolvedValue("PONG"), quit: vi.fn(), exists: vi.fn().mockResolvedValue(1), call: vi.fn() } as unknown as RedisClient;
  return { db, redis };
}

describe("conversation history proxy routes", () => {
  it("requires JWT auth and proxies list, detail, update, and delete to FastAPI", async () => {
    const deps = mockDeps();
    const app = await buildApp({ env: testEnv, dbClient: deps.db, redisClient: deps.redis, skipInit: true });
    const sampleConv = {
      conversation_id: "conv-1", user_id: "u-1", title: "Krutrim MCP chat", pinned: false,
      provider: "krutrim", model: "gpt-oss-120b", message_count: 2, last_message_preview: "Hi",
      created_at: "2026-12-14T08:00:00Z", updated_at: "2026-12-14T08:00:00Z",
    };
    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/internal/v1/conversations/u-1?limit=50")) {
        return new Response(JSON.stringify({ user_id: "u-1", storage_backend: "astra_db", conversations: [sampleConv] }), { status: 200 });
      }
      if (url.endsWith("/internal/v1/conversations/u-1/conv-1") && init?.method === "GET") {
        return new Response(JSON.stringify({ conversation: sampleConv, messages: [{ message_id: "m1", role: "user", content: "Hi", sequence: 1 }], storage_backend: "astra_db" }), { status: 200 });
      }
      if (url.endsWith("/internal/v1/conversations/u-1/conv-1") && init?.method === "PATCH") {
        return new Response(JSON.stringify({ conversation: { ...sampleConv, pinned: true }, storage_backend: "astra_db" }), { status: 200 });
      }
      if (url.endsWith("/internal/v1/conversations/u-1/conv-1") && init?.method === "DELETE") {
        return new Response(JSON.stringify({ deleted: true, conversation_id: "conv-1" }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: "NOT_FOUND" }), { status: 404 });
    });

    await app.register(chatRoutes, { prefix: "/api/v1/mock-conv", env: testEnv, fetchFn: fetchMock as typeof fetch });
    expect((await app.inject({ method: "GET", url: "/api/v1/mock-conv/conversations" })).statusCode).toBe(401);

    const auth = { authorization: `Bearer ${app.jwt.sign({ sub: "u-1", email: "a@b.com", username: "aditya" })}` };
    const listRes = await app.inject({ method: "GET", url: "/api/v1/mock-conv/conversations", headers: auth });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json().conversations[0].conversation_id).toBe("conv-1");

    const detailRes = await app.inject({ method: "GET", url: "/api/v1/mock-conv/conversations/conv-1", headers: auth });
    expect(detailRes.statusCode).toBe(200);
    expect(detailRes.json().messages).toHaveLength(1);

    const patchRes = await app.inject({ method: "PATCH", url: "/api/v1/mock-conv/conversations/conv-1", headers: auth, payload: { pinned: true } });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().conversation.pinned).toBe(true);

    const delRes = await app.inject({ method: "DELETE", url: "/api/v1/mock-conv/conversations/conv-1", headers: auth });
    expect(delRes.statusCode).toBe(200);
    expect(delRes.json().deleted).toBe(true);
    await app.close();
  });
});
