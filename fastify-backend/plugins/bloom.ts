import fp from "fastify-plugin";
import type { FastifyInstance } from "fastify";

export interface BloomService {
  key: string;
  ensureFilter(): Promise<boolean>;
  mightExist(value: string): Promise<boolean | null>;
  add(value: string): Promise<boolean>;
}

export interface BloomPluginOptions {
  key?: string;
  errorRate?: number;
  capacity?: number;
}

declare module "fastify" {
  interface FastifyInstance {
    bloom: BloomService;
  }
}

const DEFAULT_BLOOM_KEY = "project_mcp:users:bloom";
const DEFAULT_ERROR_RATE = 0.001;
const DEFAULT_CAPACITY = 100_000;
const normalizeKeyValue = (value: string) => value.trim().toLowerCase();
const isAlreadyExistsError = (err: unknown) =>
  err instanceof Error && /exists|key already/i.test(err.message);

async function bloomPlugin(
  app: FastifyInstance,
  options: BloomPluginOptions = {},
): Promise<void> {
  const key = options.key ?? process.env.BLOOM_USERS_KEY ?? DEFAULT_BLOOM_KEY;
  const errorRate = options.errorRate ?? DEFAULT_ERROR_RATE;
  const capacity = options.capacity ?? DEFAULT_CAPACITY;

  const bloom: BloomService = {
    key,
    async ensureFilter(): Promise<boolean> {
      if (!app.redis.isConfigured) return false;
      try {
        await app.redis.call("BF.RESERVE", key, errorRate, capacity);
        return true;
      } catch (err) {
        if (isAlreadyExistsError(err)) return true;
        app.log.warn({ err, key }, "Bloom filter reserve skipped");
        return false;
      }
    },
    async mightExist(value: string): Promise<boolean | null> {
      if (!app.redis.isConfigured) return null;
      try {
        const result = await app.redis.call("BF.EXISTS", key, normalizeKeyValue(value));
        return Number(result) === 1;
      } catch (err) {
        app.log.warn({ err, key }, "Bloom BF.EXISTS failed; falling back to Neon");
        return null;
      }
    },
    async add(value: string): Promise<boolean> {
      if (!app.redis.isConfigured) return false;
      try {
        await app.redis.call("BF.ADD", key, normalizeKeyValue(value));
        return true;
      } catch (err) {
        app.log.warn({ err, key }, "Bloom BF.ADD failed");
        return false;
      }
    },
  };

  app.decorate("bloom", bloom);
}

export default fp(bloomPlugin, { name: "bloom-plugin", dependencies: ["redis-plugin"] });
