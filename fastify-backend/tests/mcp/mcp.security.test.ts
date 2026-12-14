import { describe, expect, it } from "vitest";
import { sanitizeLogMetadata } from "../../modules/logs/log.types.js";
import { createMcpExecutionService } from "../../modules/mcp/mcp.execution.js";
import { createSsrfGuard } from "../../modules/mcp/mcp.ssrf.js";
import { createMcpService } from "../../modules/mcp/mcp.service.js";
import { startMockMcpServer } from "./mockMcpServer.js";
import { bootMcpTestApp, makeTestEnv } from "./testApp.js";

describe("MCP Security: Cross-Server Tool Collisions, Ajv, Timeouts, Isolation, SSRF & Log Redaction", () => {
  it("blocks localhost, private IPs, metadata endpoints, unsafe schemes & DNS rebinding to internal IPs", async () => {
    const guard = createSsrfGuard(makeTestEnv({ ALLOW_LOCAL_MCP: false, NODE_ENV: "production" }), (async () => [{ address: "127.0.0.1", family: 4 }]) as never);
    for (const bad of ["http://localhost:4000/mcp", "http://127.0.0.1/mcp", "http://10.0.0.1/mcp", "http://192.168.1.5/mcp", "http://169.254.169.254/latest/meta-data", "http://[::1]/mcp", "ftp://example.com/mcp", "https://rebind.example/mcp"]) {
      await expect(guard.assertSafeUrl(bad)).rejects.toThrow();
    }
  });

  it("handles duplicate tool names, Ajv schema validation, user isolation & zero secret leaks", async () => {
    const s1 = await startMockMcpServer({ name: "github-mcp", auth: { type: "none" } });
    const s2 = await startMockMcpServer({ name: "slack-mcp", auth: { type: "api_key", headerName: "x-api-key", expectedValue: "secret-k" } });
    const { app, db, env, authHeaderFor } = await bootMcpTestApp();
    const svc = createMcpService(db, env);
    const userA = authHeaderFor("user-a");
    const userB = authHeaderFor("user-b");

    const c1 = (await app.inject({ method: "POST", url: "/api/mcp/servers", headers: userA, payload: { name: "GitHub", serverUrl: s1.mcpUrl, authType: "none" } })).json();
    const c2 = (await app.inject({ method: "POST", url: "/api/mcp/servers", headers: userA, payload: { name: "Slack", serverUrl: s2.mcpUrl, authType: "api_key", credentials: { headerName: "x-api-key", headerPrefix: "", apiKey: "secret-k" } } })).json();

    const projected = await svc.buildExternalToolsForChat("user-a");
    const matching = projected.filter((t) => t.qualified_name.endsWith("__search_items"));
    expect(matching).toHaveLength(2);
    expect(matching[0].qualified_name).not.toBe(matching[1].qualified_name);

    const searchTool = c1.tools.find((t: { tool_name: string }) => t.tool_name === "search_items");
    const badArgs = await app.inject({ method: "POST", url: `/api/mcp/tools/${searchTool.id}/execute`, headers: userA, payload: { arguments: { query: "" } } });
    expect(badArgs.statusCode).toBe(400);
    expect(badArgs.json().error).toBe("TOOL_SCHEMA_VALIDATION_ERROR");

    expect((await app.inject({ method: "GET", url: `/api/mcp/servers/${c2.server.id}`, headers: userB })).statusCode).toBe(404);
    expect((await app.inject({ method: "DELETE", url: `/api/mcp/servers/${c2.server.id}`, headers: userB })).statusCode).toBe(404);
    expect((await app.inject({ method: "POST", url: `/api/mcp/tools/${searchTool.id}/execute`, headers: userB, payload: { arguments: { query: "x" } } })).statusCode).toBe(404);
    expect(JSON.stringify(c2)).not.toContain("secret-k");
    expect(sanitizeLogMetadata({ apiKey: "secret-k", serverName: "Slack" })?.apiKey).toBe("[REDACTED]");

    const r1 = await app.inject({ method: "POST", url: "/api/mcp/internal/execute", headers: { "x-internal-secret": env.INTERNAL_SERVICE_SECRET }, payload: { user_id: "user-a", server_id: c1.server.id, tool_name: "search_items", arguments: { query: "q1" } } });
    const r2 = await app.inject({ method: "POST", url: "/api/mcp/internal/execute", headers: { "x-internal-secret": env.INTERNAL_SERVICE_SECRET }, payload: { user_id: "user-a", server_id: c2.server.id, tool_name: "search_items", arguments: { query: "q2" } } });
    expect(r1.json().resultText).toContain("github-mcp");
    expect(r2.json().resultText).toContain("slack-mcp");

    await Promise.all([app.close(), s1.close(), s2.close()]);
  }, 20_000);

  it("enforces MCP tool execution timeouts cleanly", async () => {
    const slowSrv = await startMockMcpServer({ name: "slow", auth: { type: "none" } });
    const { db, env } = await bootMcpTestApp();
    const svc = createMcpService(db, env);
    const { server } = await svc.registry.registerServer("u-t", { name: "Slow", serverUrl: slowSrv.mcpUrl, transportType: "streamable_http", authType: "none", autoConnect: true });
    const fastTimeoutExec = createMcpExecutionService(db, (await import("../../modules/mcp/mcp.client.js")).createMcpConnectionService(svc.authService, (await import("../../modules/mcp/mcp.ssrf.js")).createSsrfGuard(env), svc.pool), svc.authService, { emitAuthEvent: async () => undefined, emitMcpEvent: async () => undefined }, 60);
    await expect(fastTimeoutExec.execute({ userId: "u-t", serverId: server.id, toolName: "slow_tool", args: { delayMs: 400 }, requestId: "r-to" })).rejects.toMatchObject({ code: "TOOL_EXECUTION_TIMEOUT" });
    svc.closePool();
    await slowSrv.close();
  }, 15_000);
});
