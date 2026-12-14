import { describe, expect, it } from "vitest";
import { createCredentialCrypto } from "../../modules/mcp/mcp.crypto.js";
import { bootMcpTestApp, makeTestEnv } from "./testApp.js";

describe("Universal MCP routes, crypto key rotation & demo Video MCP", () => {
  it("encrypts/decrypts credentials across rotated key versions", () => {
    const oldEnv = makeTestEnv({ MCP_ENCRYPTION_KEYS_JSON: JSON.stringify({ v1: "old-master-key-000" }) });
    const rotatedEnv = makeTestEnv({ MCP_ENCRYPTION_KEYS_JSON: JSON.stringify({ v2: "new-master-key-999", v1: "old-master-key-000" }) });
    const encOld = createCredentialCrypto(oldEnv).encryptJson({ apiKey: "top-secret-key" });
    expect(encOld.ciphertext).not.toContain("top-secret-key");
    const c2 = createCredentialCrypto(rotatedEnv);
    expect(c2.activeVersion).toBe("v2");
    expect(c2.decryptJson<{ apiKey: string }>(encOld.ciphertext)?.apiKey).toBe("top-secret-key");
  });

  it("connects to built-in Video MCP, executes tools, exposes chat tools, and deletes cleanly", async () => {
    const { app, env, address, authHeaderFor } = await bootMcpTestApp();
    const auth = authHeaderFor("user-1", "aditya");

    const created = await app.inject({
      method: "POST", url: "/api/mcp/servers", headers: auth,
      payload: { name: "Video MCP", serverUrl: `${address}/api/mcp/demo/video`, transportType: "streamable_http", authType: "api_key", credentials: { apiKey: "demo-video-token" } },
    });
    expect(created.statusCode).toBe(201);
    const { server, tools } = created.json();
    expect(server.connectionStatus).toBe("TOOLS_AVAILABLE");
    expect(JSON.stringify(created.json())).not.toContain("demo-video-token");
    expect(tools.map((t: { tool_name: string }) => t.tool_name)).toEqual(["find_your_videos", "update_video_description", "update_video_tags"]);

    const tagTool = tools.find((t: { tool_name: string }) => t.tool_name === "update_video_tags");
    const execRes = await app.inject({ method: "POST", url: `/api/v1/mcp/tools/${tagTool.id}/execute`, headers: auth, payload: { arguments: { video_id: "vid_101", tags: ["mcp", "oauth"] } } });
    expect(execRes.statusCode).toBe(200);
    expect(JSON.parse(execRes.json().resultText).video.tags).toEqual(["mcp", "oauth"]);

    expect((await app.inject({ method: "POST", url: "/api/mcp/internal/execute", payload: { user_id: "user-1", server_id: server.id, tool_name: "find_your_videos", arguments: {} } })).statusCode).toBe(403);
    const internalRes = await app.inject({
      method: "POST", url: "/api/mcp/internal/execute", headers: { "x-internal-secret": env.INTERNAL_SERVICE_SECRET },
      payload: { user_id: "user-1", server_id: server.id, tool_name: "find_your_videos", arguments: { query: "mcp" } },
    });
    expect(internalRes.statusCode).toBe(200);
    expect(JSON.parse(internalRes.json().resultText).count).toBeGreaterThanOrEqual(1);

    const chatTools = await app.inject({ method: "GET", url: "/api/mcp/servers", headers: auth });
    expect(chatTools.json().servers[0].toolCount).toBe(3);

    const del = await app.inject({ method: "DELETE", url: `/api/mcp/servers/${server.id}`, headers: auth });
    expect(del.statusCode).toBe(200);
    await app.close();
  }, 15_000);
});
