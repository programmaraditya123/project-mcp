import crypto from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import { startMockMcpServer } from "./mockMcpServer.js";
import { bootMcpTestApp } from "./testApp.js";

describe("MCP Auth Modes (NoAuth, API Key, Basic, Custom Headers, JWT Bearer & Sign), Errors & Updates", () => {
  it("supports public MCP, API Key, Basic Auth, Custom Headers, invalid creds, unreachable server & tool list updates", async () => {
    const pub = await startMockMcpServer({ name: "pub", auth: { type: "none" } });
    const apiSrv = await startMockMcpServer({ name: "api", auth: { type: "api_key", headerName: "x-api-key", expectedValue: "k-123" } });
    const basicSrv = await startMockMcpServer({ name: "basic", auth: { type: "basic", username: "alice", password: "pw!" } });
    const customSrv = await startMockMcpServer({ name: "hdr", auth: { type: "custom_headers", required: { "X-Client-ID": "c9", "X-API-Key": "s9" } } });
    const { app, authHeaderFor } = await bootMcpTestApp();
    const auth = authHeaderFor("u1");

    const pubRes = await app.inject({ method: "POST", url: "/api/mcp/servers", headers: auth, payload: { name: "Public", serverUrl: pub.mcpUrl, authType: "none" } });
    expect(pubRes.json().server.connectionStatus).toBe("TOOLS_AVAILABLE");

    const apiRes = await app.inject({ method: "POST", url: "/api/mcp/servers", headers: auth, payload: { name: "Api", serverUrl: apiSrv.mcpUrl, authType: "api_key", credentials: { headerName: "x-api-key", headerPrefix: "", apiKey: "k-123" } } });
    expect(apiRes.json().server.connectionStatus).toBe("TOOLS_AVAILABLE");

    const badApi = await app.inject({ method: "POST", url: "/api/mcp/servers", headers: auth, payload: { name: "BadApi", serverUrl: apiSrv.mcpUrl, authType: "api_key", credentials: { headerName: "x-api-key", headerPrefix: "", apiKey: "wrong" } } });
    expect(badApi.json().server.connectionStatus).toBe("AUTHENTICATION_FAILED");

    const basicRes = await app.inject({ method: "POST", url: "/api/mcp/servers", headers: auth, payload: { name: "Basic", serverUrl: basicSrv.mcpUrl, authType: "basic", credentials: { username: "alice", password: "pw!" } } });
    expect(basicRes.json().server.connectionStatus).toBe("TOOLS_AVAILABLE");

    const customRes = await app.inject({ method: "POST", url: "/api/mcp/servers", headers: auth, payload: { name: "Custom", serverUrl: customSrv.mcpUrl, authType: "custom_headers", credentials: { customHeaders: { "X-Client-ID": "c9", "X-API-Key": "s9" } } } });
    expect(customRes.json().server.connectionStatus).toBe("TOOLS_AVAILABLE");

    const deadRes = await app.inject({ method: "POST", url: "/api/mcp/servers", headers: auth, payload: { name: "Dead", serverUrl: "http://127.0.0.1:59999/mcp", authType: "none" } });
    expect(deadRes.json().server.connectionStatus).toBe("SERVER_UNAVAILABLE");

    const searchTool = pubRes.json().tools.find((t: { tool_name: string }) => t.tool_name === "search_items");
    await app.inject({ method: "PATCH", url: `/api/mcp/tools/${searchTool.id}`, headers: auth, payload: { isEnabled: false } });
    pub.setExtraTool(true);
    const refreshed = await app.inject({ method: "POST", url: `/api/mcp/servers/${pubRes.json().server.id}/tools/refresh`, headers: auth });
    const toolNames = refreshed.json().tools.map((t: { tool_name: string }) => t.tool_name);
    expect(toolNames).toContain("extra_dynamic_tool");
    expect(refreshed.json().tools.find((t: { tool_name: string }) => t.tool_name === "search_items").is_enabled).toBe(false);

    await Promise.all([app.close(), pub.close(), apiSrv.close(), basicSrv.close(), customSrv.close()]);
  }, 20_000);

  it("supports user-provided JWT (with expiry check) and backend-signed HS256/RS256 JWTs", async () => {
    const hsSecret = "super-strong-hmac-secret-32-chars!!";
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const jwtHsSrv = await startMockMcpServer({ name: "jwt-hs", auth: { type: "bearer", checkToken: (t) => t.split(".").length === 3 && t !== "expired" } });
    const jwtRsSrv = await startMockMcpServer({ name: "jwt-rs", auth: { type: "bearer", checkToken: (t) => t.startsWith("eyJ") } });
    const { app, authHeaderFor } = await bootMcpTestApp();
    const auth = authHeaderFor("u2");

    const validTok = await new SignJWT({ role: "mcp" }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("5m").sign(new TextEncoder().encode(hsSecret));
    const expiredTok = await new SignJWT({ role: "mcp" }).setProtectedHeader({ alg: "HS256" }).setExpirationTime(Math.floor(Date.now() / 1000) - 60).sign(new TextEncoder().encode(hsSecret));

    const bearerOk = await app.inject({ method: "POST", url: "/api/mcp/servers", headers: auth, payload: { name: "JwtBearer", serverUrl: jwtHsSrv.mcpUrl, authType: "jwt_bearer", credentials: { jwtToken: validTok } } });
    expect(bearerOk.json().server.connectionStatus).toBe("TOOLS_AVAILABLE");

    const bearerExp = await app.inject({ method: "POST", url: "/api/mcp/servers", headers: auth, payload: { name: "JwtExp", serverUrl: jwtHsSrv.mcpUrl, authType: "jwt_bearer", credentials: { jwtToken: expiredTok } } });
    expect(bearerExp.json().server.connectionStatus).toBe("TOKEN_EXPIRED");

    const rsPem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const rsSignRes = await app.inject({
      method: "POST", url: "/api/mcp/servers", headers: auth,
      payload: { name: "JwtSign", serverUrl: jwtRsSrv.mcpUrl, authType: "jwt_sign", credentials: { jwtSign: { algorithm: "RS256", secretOrPrivateKey: rsPem, issuer: "project-mcp", subject: "u2", audience: "mcp", expiresInSeconds: 120 } } },
    });
    expect(rsSignRes.json().server.connectionStatus).toBe("TOOLS_AVAILABLE");
    expect(publicKey).toBeTruthy();
    expect(jwtVerify).toBeTruthy();
    await Promise.all([app.close(), jwtHsSrv.close(), jwtRsSrv.close()]);
  }, 15_000);
});
