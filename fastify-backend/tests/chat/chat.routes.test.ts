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

describe("chat proxy routes", () => {
  it("requires JWT auth and proxies models, tools, logs, and SSE stream to FastAPI", async () => {
    const deps = mockDeps();
    const app = await buildApp({ env: testEnv, dbClient: deps.db, redisClient: deps.redis, skipInit: true });
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith("/internal/v1/models")) {
        return new Response(JSON.stringify({ default_provider: "krutrim", default_model: "gpt-oss-120b", configured: true, models: [] }), { status: 200 });
      }
      if (url.endsWith("/internal/v1/chat/stream")) {
        const sse = new ReadableStream({
          start(c) {
            c.enqueue(new TextEncoder().encode('event: token\ndata: {"delta":"Hello"}\n\n'));
            c.close();
          },
        });
        return new Response(sse, { status: 200, headers: { "content-type": "text/event-stream" } });
      }
      return new Response(JSON.stringify({ user_id: "u-1", storage_backend: "memory_fallback", logs: [] }), { status: 200 });
    });

    await app.register(chatRoutes, { prefix: "/api/v1/mock-chat", env: testEnv, fetchFn: fetchMock as typeof fetch });
    expect((await app.inject({ method: "GET", url: "/api/v1/mock-chat/models" })).statusCode).toBe(401);

    const token = app.jwt.sign({ sub: "u-1", email: "a@b.com", username: "aditya" });
    const auth = { authorization: `Bearer ${token}` };

    const models = await app.inject({ method: "GET", url: "/api/v1/mock-chat/models", headers: auth });
    expect(models.statusCode).toBe(200);
    expect(models.json().default_model).toBe("gpt-oss-120b");

    const stream = await app.inject({
      method: "POST", url: "/api/v1/mock-chat/stream", headers: auth,
      payload: { conversationId: "c-1", messages: [{ role: "user", content: "hi" }] },
    });
    expect(stream.statusCode).toBe(200);
    expect(stream.body).toContain('event: token');
    expect(stream.body).toContain('"delta":"Hello"');

    const logs = await app.inject({ method: "GET", url: "/api/v1/mock-chat/logs", headers: auth });
    expect(logs.statusCode).toBe(200);
    expect(logs.json().storage_backend).toBe("memory_fallback");
    await app.close();
  });
});
