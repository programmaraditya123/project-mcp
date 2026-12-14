import { describe, expect, it, vi } from "vitest";
import { buildApp } from "../../app.js";
import type { DatabaseClient } from "../../config/db.js";
import type { AppEnv } from "../../config/env.js";
import type { RedisClient } from "../../config/redis.js";
import { decryptMcpAuth, encryptMcpAuth } from "../../modules/mcp/mcp.crypto.js";
import type { McpServerRecord } from "../../modules/mcp/mcp.types.js";

const testEnv: AppEnv = {
  PORT: 4000, NODE_ENV: "test", FRONTEND_ORIGIN: "https://mcps.vidorahub.com",
  DATABASE_URL: "postgresql://test:test@localhost/test", REDIS_URL: "redis://localhost:6379",
  GOOGLE_CLIENT_ID: "test-google-client-id", JWT_ACCESS_SECRET: "test-access-secret-123456",
  JWT_REFRESH_SECRET: "test-refresh-secret-123456", FASTAPI_URL: "http://localhost:8000",
  GO_LOG_URL: "http://localhost:8080", INTERNAL_SERVICE_SECRET: "test-internal-secret",
};

function createMockDb(): DatabaseClient {
  const rows = new Map<string, McpServerRecord>();
  return {
    pool: {} as DatabaseClient["pool"],
    close: vi.fn().mockResolvedValue(undefined),
    query: vi.fn().mockImplementation(async (sql: string, p: unknown[] = []) => {
      if (sql.includes("INSERT INTO mcp_servers")) {
        const rec: McpServerRecord = { id: `srv-${rows.size + 1}`, user_id: String(p[0]), name: String(p[1]), server_url: String(p[2]), transport: p[3] as McpServerRecord["transport"], auth_type: p[4] as McpServerRecord["auth_type"], encrypted_auth: p[5] as string | null, enabled: Boolean(p[6]), discovered_tools: [], last_tested_at: null, last_error: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
        rows.set(rec.id, rec);
        return [rec];
      }
      if (sql.includes("SELECT") && sql.includes("WHERE id = $1 AND user_id = $2")) {
        const r = rows.get(String(p[0]));
        return r && r.user_id === String(p[1]) ? [r] : [];
      }
      if (sql.includes("SELECT") && sql.includes("WHERE user_id = $1")) return [...rows.values()].filter((r) => r.user_id === String(p[0]));
      if (sql.includes("UPDATE mcp_servers SET discovered_tools")) {
        const r = rows.get(String(p[0])); if (!r) return [];
        r.discovered_tools = JSON.parse(String(p[2])); r.last_error = p[3] as string | null; return [r];
      }
      return [];
    }),
  } as unknown as DatabaseClient;
}

describe("MCP server encryption, discovery, auth, and tool execution", () => {
  it("encrypts credentials, discovers video tools via MCP SDK, and executes updates", async () => {
    const enc = encryptMcpAuth({ bearerToken: "super-secret" }, testEnv.JWT_ACCESS_SECRET);
    expect(enc).not.toContain("super-secret");
    expect(decryptMcpAuth(enc, testEnv.JWT_ACCESS_SECRET).bearerToken).toBe("super-secret");

    const redis = { ping: vi.fn().mockResolvedValue("PONG"), quit: vi.fn(), exists: vi.fn().mockResolvedValue(1), call: vi.fn() } as unknown as RedisClient;
    const app = await buildApp({ env: testEnv, dbClient: createMockDb(), redisClient: redis, skipInit: true });
    const address = await app.listen({ port: 0, host: "127.0.0.1" });
    const jwt = app.jwt.sign({ sub: "user-1", email: "a@b.com", username: "aditya" });
    const auth = { authorization: `Bearer ${jwt}` };

    const created = await app.inject({
      method: "POST", url: "/api/v1/mcp/servers", headers: auth,
      payload: { name: "Video Platform MCP", serverUrl: `${address}/api/v1/mcp/demo/video`, transport: "streamable_http", authType: "bearer", auth: { bearerToken: "demo-video-token" } },
    });
    expect(created.statusCode).toBe(201);
    const srv = created.json().server;
    expect(srv.hasAuth).toBe(true);
    expect(JSON.stringify(srv)).not.toContain("demo-video-token");
    expect(srv.discoveredTools.map((t: { name: string }) => t.name)).toEqual(["find_your_videos", "update_video_tags", "update_video_description"]);

    const tagRes = await app.inject({
      method: "POST", url: `/api/v1/mcp/servers/${srv.id}/execute`, headers: auth,
      payload: { toolName: "update_video_tags", arguments: { video_id: "vid_101", tags: ["mcp", "video", "ai"] } },
    });
    expect(tagRes.statusCode).toBe(200);
    expect(tagRes.json().result.video.tags).toEqual(["mcp", "video", "ai"]);

    expect((await app.inject({ method: "POST", url: "/api/v1/mcp/internal/execute", payload: { user_id: "user-1", server_id: srv.id, tool_name: "find_your_videos", arguments: {} } })).statusCode).toBe(401);
    const internalRes = await app.inject({
      method: "POST", url: "/api/v1/mcp/internal/execute", headers: { "x-internal-secret": testEnv.INTERNAL_SERVICE_SECRET },
      payload: { user_id: "user-1", server_id: srv.id, tool_name: "find_your_videos", arguments: { query: "mcp" } },
    });
    expect(internalRes.statusCode).toBe(200);
    expect(internalRes.json().result.count).toBeGreaterThanOrEqual(1);
    await app.close();
  }, 15_000);
});
