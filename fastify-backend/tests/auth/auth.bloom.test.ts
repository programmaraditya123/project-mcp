import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { RedisClient } from "../../config/redis.js";
import bloomPlugin from "../../plugins/bloom.plugin.js";
import {
  addUsernameToBloom,
  initBloomFilter,
  mightExistUsername,
  seedBloomUsernames,
} from "../../modules/auth/auth.bloom.js";

function createMockRedis(options: { bloomSupported?: boolean; bfExists?: number; sismember?: number } = {}) {
  const { bloomSupported = true, bfExists = 0, sismember = 0 } = options;
  return {
    exists: vi.fn().mockResolvedValue(0),
    call: vi.fn().mockImplementation(async (cmd: string) => {
      if (!bloomSupported) throw new Error("ERR unknown command 'BF.RESERVE'");
      if (cmd === "BF.EXISTS") return bfExists;
      return "OK";
    }),
    sismember: vi.fn().mockResolvedValue(sismember),
    sadd: vi.fn().mockResolvedValue(1),
  } as unknown as RedisClient & { call: ReturnType<typeof vi.fn>; sadd: ReturnType<typeof vi.fn> };
}

describe("auth.bloom", () => {
  it("initializes RedisBloom when BF.RESERVE succeeds", async () => {
    const redis = createMockRedis({ bloomSupported: true });
    const mode = await initBloomFilter(redis);
    expect(mode).toBe("redisbloom");
    expect(redis.call).toHaveBeenCalledWith("BF.RESERVE", "usernames:bloom", 0.001, 1_000_000);
  });

  it("falls back to set_fallback when RedisBloom module is absent", async () => {
    const redis = createMockRedis({ bloomSupported: false });
    const mode = await initBloomFilter(redis);
    expect(mode).toBe("set_fallback");
  });

  it("queries BF.EXISTS and normalizes usernames", async () => {
    const redis = createMockRedis({ bfExists: 1 });
    const hit = await mightExistUsername(redis, "  Aditya_01 ", "redisbloom");
    expect(hit).toBe(true);
    expect(redis.call).toHaveBeenCalledWith("BF.EXISTS", "usernames:bloom", "aditya_01");
  });

  it("seeds usernames into Bloom filter on warmup", async () => {
    const redis = createMockRedis({ bloomSupported: true });
    const count = await seedBloomUsernames(redis, ["alice", "bob", " "], "redisbloom");
    expect(count).toBe(2);
    await addUsernameToBloom(redis, "charlie", "redisbloom");
    expect(redis.call).toHaveBeenCalledWith("BF.ADD", "usernames:bloom", "charlie");
  });

  it("skips bloom warmup gracefully if Redis hangs during boot", async () => {
    const hangingRedis = {
      exists: vi.fn().mockImplementation(() => new Promise(() => {})),
      disconnect: vi.fn(),
      quit: vi.fn().mockResolvedValue("OK"),
    } as unknown as RedisClient;
    const app = Fastify({ logger: false });
    await app.register(bloomPlugin, {
      env: { REDIS_URL: "redis://localhost:6379" },
      redisClient: hangingRedis,
      bootTimeoutMs: 50,
    });
    expect(app.bloomMode).toBe("redisbloom");
    await app.close();
  });
});
