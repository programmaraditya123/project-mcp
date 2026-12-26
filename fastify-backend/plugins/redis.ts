import { Redis } from "ioredis";
import fp from "fastify-plugin";
import type { FastifyInstance } from "fastify";

export interface RedisLike {
  status: string;
  call(command: string, ...args: (string | number)[]): Promise<unknown>;
  ping(): Promise<string>;
  quit(): Promise<string>;
  on?(event: string, listener: (...args: unknown[]) => void): unknown;
}

export interface RedisClientWrapper {
  isConfigured: boolean;
  isReady(): boolean;
  raw: RedisLike | null;
  call(command: string, ...args: (string | number)[]): Promise<unknown>;
  ping(): Promise<boolean>;
}

export interface RedisPluginOptions {
  url?: string;
  client?: RedisLike;
}

declare module "fastify" {
  interface FastifyInstance {
    redis: RedisClientWrapper;
  }
}

const createRedisError = () =>
  Object.assign(new Error("Redis client is not configured"), { statusCode: 503, code: "REDIS_NOT_CONFIGURED" });

async function redisPlugin(
  app: FastifyInstance,
  options: RedisPluginOptions = {},
): Promise<void> {
  const redisUrl = options.url ?? process.env.REDIS_URL;
  const shouldOwnClient = !options.client && Boolean(redisUrl);
  const raw: RedisLike | null = options.client
    ? options.client
    : shouldOwnClient && redisUrl
      ? new Redis(redisUrl, {
          lazyConnect: true,
          maxRetriesPerRequest: 2,
          enableOfflineQueue: false,
          retryStrategy: (attempt) => Math.min(attempt * 200, 2_000),
        })
      : null;

  raw?.on?.("error", (err) => app.log.warn({ err }, "Redis connection warning"));

  const wrapper: RedisClientWrapper = {
    isConfigured: raw !== null,
    isReady: () => raw?.status === "ready",
    raw,
    async call(command, ...args) {
      if (!raw) throw createRedisError();
      return raw.call(command, ...args);
    },
    async ping() {
      if (!raw) return false;
      try {
        return (await raw.ping()) === "PONG";
      } catch {
        return false;
      }
    },
  };

  app.decorate("redis", wrapper);
  if (shouldOwnClient && raw) {
    app.addHook("onClose", async () => {
      if (raw.status !== "end") await raw.quit().catch(() => undefined);
    });
  }
}

export default fp(redisPlugin, { name: "redis-plugin" });
