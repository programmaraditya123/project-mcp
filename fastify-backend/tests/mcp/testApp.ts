import { vi } from "vitest";
import { buildApp } from "../../app.js";
import type { AppEnv } from "../../config/env.js";
import type { RedisClient } from "../../config/redis.js";
import { createMockMcpDb } from "./mockDb.js";

/** Build isolated test AppEnv with optional overrides. */
export function makeTestEnv(overrides?: Partial<AppEnv>): AppEnv {
  return {
    PORT: 4000,
    NODE_ENV: "test",
    FRONTEND_ORIGIN: "https://mcps.vidorahub.com",
    DATABASE_URL: "postgresql://test:test@localhost/test",
    REDIS_URL: "redis://localhost:6379",
    GOOGLE_CLIENT_ID: "test-google-client-id",
    JWT_ACCESS_SECRET: "test-access-secret-123456",
    JWT_REFRESH_SECRET: "test-refresh-secret-123456",
    FASTAPI_URL: "http://localhost:8000",
    GO_LOG_URL: "http://localhost:8080",
    INTERNAL_SERVICE_SECRET: "test-internal-secret",
    ALLOW_LOCAL_MCP: true,
    ...overrides,
  };
}

/** Boot an isolated Fastify test app backed by in-memory Neon & Redis mocks. */
export async function bootMcpTestApp(overrides?: Partial<AppEnv>) {
  const env = makeTestEnv(overrides);
  const db = createMockMcpDb();
  const redis = {
    ping: vi.fn().mockResolvedValue("PONG"),
    quit: vi.fn(),
    exists: vi.fn().mockResolvedValue(1),
    call: vi.fn(),
  } as unknown as RedisClient;
  const app = await buildApp({ env, dbClient: db, redisClient: redis, skipInit: true });
  const address = await app.listen({ port: 0, host: "127.0.0.1" });
  const authHeaderFor = (sub: string, username = sub) => ({
    authorization: `Bearer ${app.jwt.sign({ sub, email: `${sub}@example.com`, username })}`,
  });
  return { app, db, env, address, authHeaderFor };
}
