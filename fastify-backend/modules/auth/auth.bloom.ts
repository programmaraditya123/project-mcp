import type { RedisClient } from "../../config/redis.js";

export const BLOOM_KEY = "usernames:bloom";
export const FALLBACK_SET_KEY = "usernames:set";
export const BLOOM_ERROR_RATE = 0.001;
export const BLOOM_CAPACITY = 1_000_000;

export type BloomMode = "redisbloom" | "set_fallback";

/** Initialize RedisBloom filter or fall back cleanly to Redis SET if module absent. */
export async function initBloomFilter(redis: RedisClient): Promise<BloomMode> {
  try {
    const exists = await redis.exists(BLOOM_KEY);
    if (!exists) {
      await redis.call("BF.RESERVE", BLOOM_KEY, BLOOM_ERROR_RATE, BLOOM_CAPACITY);
    }
    return "redisbloom";
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("item exists")) {
      return "redisbloom";
    }
    return "set_fallback";
  }
}

/** Check if username might exist (0 = definitely free, 1 = verify in Neon). */
export async function mightExistUsername(
  redis: RedisClient,
  username: string,
  mode: BloomMode = "redisbloom"
): Promise<boolean> {
  const normalized = username.trim().toLowerCase();
  if (mode === "redisbloom") {
    try {
      const res = await redis.call("BF.EXISTS", BLOOM_KEY, normalized);
      return Number(res) === 1;
    } catch {
      const fallback = await redis.sismember(FALLBACK_SET_KEY, normalized);
      return fallback === 1;
    }
  }
  const member = await redis.sismember(FALLBACK_SET_KEY, normalized);
  return member === 1;
}

/** Add a confirmed username into RedisBloom (or fallback SET). */
export async function addUsernameToBloom(
  redis: RedisClient,
  username: string,
  mode: BloomMode = "redisbloom"
): Promise<void> {
  const normalized = username.trim().toLowerCase();
  if (mode === "redisbloom") {
    try {
      await redis.call("BF.ADD", BLOOM_KEY, normalized);
      return;
    } catch {
      await redis.sadd(FALLBACK_SET_KEY, normalized);
      return;
    }
  }
  await redis.sadd(FALLBACK_SET_KEY, normalized);
}

/** Warm RedisBloom filter from existing Neon PostgreSQL usernames at startup. */
export async function seedBloomUsernames(
  redis: RedisClient,
  usernames: string[],
  mode: BloomMode = "redisbloom"
): Promise<number> {
  let count = 0;
  for (const name of usernames) {
    if (name.trim()) {
      await addUsernameToBloom(redis, name, mode);
      count += 1;
    }
  }
  return count;
}
