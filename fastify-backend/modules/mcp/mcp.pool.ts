import crypto from "node:crypto";
import type { Client } from "@modelcontextprotocol/sdk/client/index.js";

interface PoolEntry { key: string; userId: string; connectionId: string; client: Client; lastUsedAt: number; }
const DEFAULT_MAX_CLIENTS = 100;
const DEFAULT_IDLE_TTL_MS = 5 * 60_000;
const closeSafe = (client: Client) => { void client.close().catch(() => undefined); };

/** Bounded LRU/TTL pool for reusing active MCP SDK Client sessions across tool calls. */
export function createMcpConnectionPool(maxEntries = DEFAULT_MAX_CLIENTS, idleTtlMs = DEFAULT_IDLE_TTL_MS) {
  const entries = new Map<string, PoolEntry>();
  const pending = new Map<string, Promise<Client>>();

  const sweepIdle = () => {
    const cutoff = Date.now() - idleTtlMs;
    for (const [k, e] of entries.entries()) if (e.lastUsedAt < cutoff) { entries.delete(k); closeSafe(e.client); }
  };

  const acquire = async (userId: string, connectionId: string, seed: string, factory: () => Promise<Client>): Promise<Client> => {
    sweepIdle();
    const key = `${userId}:${connectionId}:${crypto.createHash("sha256").update(seed).digest("hex").slice(0, 12)}`;
    const existing = entries.get(key);
    if (existing) {
      entries.delete(key); existing.lastUsedAt = Date.now(); entries.set(key, existing);
      return existing.client;
    }
    const inflight = pending.get(key);
    if (inflight) return inflight;
    const task = factory().then((client) => {
      if (entries.size >= maxEntries) {
        const oldestKey = entries.keys().next().value;
        if (oldestKey) { const ev = entries.get(oldestKey); entries.delete(oldestKey); if (ev) closeSafe(ev.client); }
      }
      entries.set(key, { key, userId, connectionId, client, lastUsedAt: Date.now() });
      return client;
    }).finally(() => pending.delete(key));
    pending.set(key, task);
    return task;
  };

  const invalidate = (userId: string, connectionId: string) => {
    for (const [k, e] of entries.entries()) {
      if (k.startsWith(`${userId}:${connectionId}:`)) {
        entries.delete(k);
        setTimeout(() => closeSafe(e.client), 1500).unref();
      }
    }
  };

  return {
    acquire,
    invalidate,
    closeAll: () => { for (const e of entries.values()) closeSafe(e.client); entries.clear(); },
    size: () => entries.size,
  };
}
export type McpConnectionPool = ReturnType<typeof createMcpConnectionPool>;
