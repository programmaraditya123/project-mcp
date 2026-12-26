import { afterEach, describe, expect, it, vi } from "vitest";
import Fastify, { type FastifyInstance } from "fastify";
import neondbPlugin from "../plugins/neondb.js";
import redisPlugin from "../plugins/redis.js";
import bloomPlugin from "../plugins/bloom.js";
import jwtPlugin, { ACCESS_TOKEN_TTL_SECONDS, REFRESH_INTERVAL_SECONDS } from "../plugins/jwt.js";

describe("fastify-backend plugins", () => {
  let app: FastifyInstance | null = null;

  afterEach(async () => {
    if (app) await app.close();
    app = null;
  });

  it("wires neondb, redis, and bloom plugins with mocked clients", async () => {
    const mockExecutor = vi.fn().mockResolvedValue([{ id: "u-1" }]);
    const mockRedis = {
      status: "ready",
      call: vi.fn(async (cmd: string) => (cmd === "BF.EXISTS" ? 0 : "OK")),
      ping: vi.fn(async () => "PONG"),
      quit: vi.fn(async () => "OK"),
    };

    app = Fastify({ logger: false });
    await app.register(neondbPlugin, { executor: mockExecutor });
    await app.register(redisPlugin, { client: mockRedis });
    await app.register(bloomPlugin, { key: "test:bloom" });

    expect(app.neondb.isConfigured).toBe(true);
    expect(await app.neondb.query("SELECT 1")).toEqual([{ id: "u-1" }]);
    expect(await app.redis.ping()).toBe(true);
    expect(await app.bloom.mightExist("Alice")).toBe(false);
    expect(await app.bloom.add("Alice")).toBe(true);
    expect(mockRedis.call).toHaveBeenCalledWith("BF.EXISTS", "test:bloom", "alice");
    expect(mockRedis.call).toHaveBeenCalledWith("BF.ADD", "test:bloom", "alice");
  }, 15_000);

  it("issues and verifies separate access and refresh JWTs", async () => {
    app = Fastify({ logger: false });
    await app.register(jwtPlugin, {
      accessSecret: "test-access-secret-value-at-least-32-chars",
      refreshSecret: "test-refresh-secret-value-at-least-32-chars",
      cookieSecure: false,
    });

    const pair = app.authTokens.issueTokenPair({ id: "u-1", username: "aditya" }, "google", "sid-1");
    expect(pair.expiresIn).toBe(ACCESS_TOKEN_TTL_SECONDS);
    expect(pair.refreshAfter).toBe(REFRESH_INTERVAL_SECONDS);

    const access = app.authTokens.verifyAccessToken(pair.accessToken);
    const refresh = app.authTokens.verifyRefreshToken(pair.refreshToken);
    expect(access.sub).toBe("u-1");
    expect(access.type).toBe("access");
    expect(refresh.method).toBe("google");
    expect(refresh.type).toBe("refresh");
    expect(() => app!.authTokens.verifyAccessToken(pair.refreshToken)).toThrow();
    expect(() => app!.authTokens.verifyRefreshToken(pair.accessToken)).toThrow();
  });

  it("returns null on bloom lookup when redis is unconfigured", async () => {
    app = Fastify({ logger: false });
    await app.register(redisPlugin, { url: "" });
    await app.register(bloomPlugin);
    expect(app.redis.isConfigured).toBe(false);
    expect(await app.bloom.mightExist("alice")).toBeNull();
    expect(await app.bloom.add("alice")).toBe(false);
  });

  it("auto-initializes schema.sql statements when autoInitSchema is enabled", async () => {
    const executed: string[] = [];
    const mockExecutor = vi.fn(async (sql: string) => { executed.push(sql); return []; });
    app = Fastify({ logger: false });
    await app.register(neondbPlugin, { executor: mockExecutor, autoInitSchema: true });
    expect(executed.some((stmt) => stmt.includes("CREATE SCHEMA IF NOT EXISTS public"))).toBe(true);
    expect(executed.some((stmt) => stmt.includes("CREATE TABLE IF NOT EXISTS public.users"))).toBe(true);
    expect(executed.some((stmt) => stmt.includes("CREATE TABLE IF NOT EXISTS public.voice_auth_profiles"))).toBe(true);
    expect(executed.some((stmt) => stmt.includes("CREATE TABLE IF NOT EXISTS public.sessions"))).toBe(true);
  });
});
