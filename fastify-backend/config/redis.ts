import { Redis } from "ioredis";
import type { AppEnv } from "./env.js";

export type RedisClient = Redis;

const CONNECT_TIMEOUT_MS = 3_000;
const COMMAND_TIMEOUT_MS = 3_000;

/** Build an ioredis client supporting standard and TLS (rediss://) connections. */
export function createRedisClient(env: Pick<AppEnv, "REDIS_URL">): RedisClient {
  const isTls = env.REDIS_URL.startsWith("rediss://");
  const client = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 2,
    connectTimeout: CONNECT_TIMEOUT_MS,
    commandTimeout: COMMAND_TIMEOUT_MS,
    enableReadyCheck: true,
    lazyConnect: false,
    retryStrategy: (times: number) => Math.min(times * 500, 5_000),
    ...(isTls ? { tls: { rejectUnauthorized: false } } : {}),
  });

  client.on("error", (err: Error) => {
    console.error("[redis] connection error:", err.message);
  });

  return client;
}

/** Check Redis connectivity for health endpoints. */
export async function pingRedis(redis: RedisClient): Promise<boolean> {
  if ("status" in redis && redis.status !== "ready") {
    return false;
  }
  try {
    const reply = await redis.ping();
    return reply === "PONG";
  } catch {
    return false;
  }
}

/** Gracefully close the Redis connection without hanging if disconnected. */
export async function closeRedis(redis: RedisClient): Promise<void> {
  if ("status" in redis && redis.status !== "ready") {
    redis.disconnect();
    return;
  }
  try {
    await redis.quit();
  } catch {
    redis.disconnect();
  }
}
