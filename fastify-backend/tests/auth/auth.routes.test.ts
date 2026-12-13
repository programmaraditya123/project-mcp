import { describe, expect, it, vi } from "vitest";
import { buildApp } from "../../app.js";
import type { DatabaseClient } from "../../config/db.js";
import type { AppEnv } from "../../config/env.js";
import type { RedisClient } from "../../config/redis.js";

const testEnv: AppEnv = {
  PORT: 4000, NODE_ENV: "test", FRONTEND_ORIGIN: "http://localhost:3000",
  DATABASE_URL: "postgresql://test:test@localhost/test", REDIS_URL: "redis://localhost:6379",
  GOOGLE_CLIENT_ID: "test-google-client-id", JWT_ACCESS_SECRET: "test-access-secret-123456",
  JWT_REFRESH_SECRET: "test-refresh-secret-123456", FASTAPI_URL: "http://localhost:8000",
  GO_LOG_URL: "http://localhost:8080", INTERNAL_SERVICE_SECRET: "test-internal-secret",
};

function createTestDeps() {
  const users = new Map<string, Record<string, unknown>>();
  const tokens = new Map<string, Record<string, unknown>>();
  const db = {
    pool: {} as DatabaseClient["pool"],
    close: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockImplementation(async (sql: string, params: unknown[] = []) => {
      if (sql.includes("SELECT 1 AS ok")) return [{ ok: 1 }];
      if (sql.includes("INSERT INTO users")) {
        const row = {
          id: "u-1", google_sub: params[0], email: params[1], username: null,
          display_name: params[2], avatar_url: params[3], created_at: "2026-12-13T00:00:00Z", updated_at: "2026-12-13T00:00:00Z",
        };
        users.set("u-1", row);
        return [row];
      }
      if (sql.includes("INSERT INTO refresh_tokens")) { tokens.set(String(params[1]), { user_id: params[0] }); return []; }
      if (sql.includes("SELECT 1 AS exists FROM users")) return [...users.values()].some((u) => u.username === params[0]) ? [{ exists: 1 }] : [];
      if (sql.includes("UPDATE users SET username")) {
        const u = users.get(String(params[0])); if (!u) return [];
        u.username = params[1]; return [u];
      }
      return [];
    }),
  } as unknown as DatabaseClient;

  const bloom = new Set<string>();
  const redis = {
    ping: vi.fn().mockResolvedValue("PONG"), quit: vi.fn().mockResolvedValue("OK"), exists: vi.fn().mockResolvedValue(1),
    call: vi.fn().mockImplementation(async (cmd: string, _k: string, val: string) => {
      if (cmd === "BF.EXISTS") return bloom.has(val) ? 1 : 0;
      if (cmd === "BF.ADD") { bloom.add(val); return 1; }
      return "OK";
    }),
  } as unknown as RedisClient;

  const googleVerifier = vi.fn().mockResolvedValue({
    sub: "google-123", email: "user@example.com", emailVerified: true, name: "Test User", picture: null,
  });
  return { db, redis, googleVerifier };
}

describe("auth routes (Google-only + RedisBloom)", () => {
  it("logs in via Google, checks Bloom availability, and claims username", async () => {
    const deps = createTestDeps();
    const app = await buildApp({ env: testEnv, dbClient: deps.db, redisClient: deps.redis, googleVerifier: deps.googleVerifier, skipInit: true });
    const loginRes = await app.inject({ method: "POST", url: "/api/v1/auth/google", payload: { credential: "valid.google.id.token.value" } });
    expect(loginRes.statusCode).toBe(200);
    const loginBody = loginRes.json();
    expect(loginBody.needsUsername).toBe(true);
    const checkRes = await app.inject({ method: "GET", url: "/api/v1/auth/check-username?username=aditya_mcp" });
    expect(checkRes.json()).toEqual({ username: "aditya_mcp", available: true, source: "bloom" });
    const claimRes = await app.inject({
      method: "POST", url: "/api/v1/auth/username", headers: { authorization: `Bearer ${loginBody.accessToken}` }, payload: { username: "aditya_mcp" },
    });
    expect(claimRes.statusCode).toBe(200);
    expect(claimRes.json().user.username).toBe("aditya_mcp");
    const recheck = await app.inject({ method: "GET", url: "/api/v1/auth/check-username?username=aditya_mcp" });
    expect(recheck.json()).toEqual({ username: "aditya_mcp", available: false, source: "db" });
    await app.close();
  }, 15_000);
});
