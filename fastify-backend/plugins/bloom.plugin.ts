import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import { closeRedis, createRedisClient, type RedisClient } from "../config/redis.js";
import type { AppEnv } from "../config/env.js";
import { initBloomFilter, seedBloomUsernames } from "../modules/auth/auth.bloom.js";

declare module "fastify" {
  interface FastifyInstance {
    redis: RedisClient;
    bloomMode: "redisbloom" | "set_fallback";
  }
}

export interface BloomPluginOptions {
  env: Pick<AppEnv, "REDIS_URL">;
  redisClient?: RedisClient;
  skipWarmup?: boolean;
  bootTimeoutMs?: number;
}

const DEFAULT_BOOT_TIMEOUT_MS = 4_000;

/** Race an async initialization task against a bounded timeout. */
async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  void promise.catch(() => undefined);
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    timer.unref();
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Fastify plugin connecting ioredis, reserving RedisBloom, and warming usernames. */
const bloomPlugin: FastifyPluginAsync<BloomPluginOptions> = async (
  fastify: FastifyInstance,
  opts: BloomPluginOptions
) => {
  const redis = opts.redisClient ?? createRedisClient(opts.env);
  let mode: "redisbloom" | "set_fallback" = "redisbloom";

  const warmBloom = async (): Promise<void> => {
    mode = await initBloomFilter(redis);
    if (!opts.skipWarmup && fastify.db) {
      const rows = await fastify.db.query<{ username: string }>(
        "SELECT username FROM users WHERE username IS NOT NULL"
      );
      await seedBloomUsernames(redis, rows.map((r) => r.username), mode);
    }
  };

  try {
    await withTimeout(warmBloom(), opts.bootTimeoutMs ?? DEFAULT_BOOT_TIMEOUT_MS, "Bloom warmup");
  } catch (err) {
    fastify.log.warn({ err }, "Bloom warmup skipped; Redis may not be ready");
  }

  fastify.decorate("redis", redis);
  fastify.decorate("bloomMode", mode);
  fastify.addHook("onClose", async () => {
    await closeRedis(redis);
  });
};

(bloomPlugin as FastifyPluginAsync<BloomPluginOptions> & Record<symbol, boolean>)[
  Symbol.for("skip-override")
] = true;

export default bloomPlugin;
