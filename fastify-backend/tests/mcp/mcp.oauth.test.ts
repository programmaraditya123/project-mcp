import { describe, expect, it } from "vitest";
import { startMockMcpServer } from "./mockMcpServer.js";
import { bootMcpTestApp } from "./testApp.js";

describe("MCP OAuth 2.1 Discovery, PKCE S256, DCR, Refresh Rotation & Revocation", () => {
  it("distinguishes OAuth 2.1 vs API Key on /auth/discover", async () => {
    const oauthSrv = await startMockMcpServer({ name: "oauth", auth: { type: "none" }, enableOAuth: true });
    const apiSrv = await startMockMcpServer({ name: "api", auth: { type: "api_key", headerName: "x-api-key", expectedValue: "k" } });
    const { app, authHeaderFor } = await bootMcpTestApp();
    const auth = authHeaderFor("u1");

    const d1 = await app.inject({ method: "POST", url: "/api/mcp/auth/discover", headers: auth, payload: { serverUrl: oauthSrv.mcpUrl } });
    expect(d1.json().suggestedAuthTypes[0]).toBe("oauth2_1");
    expect(d1.json().oauth.supportsDcr).toBe(true);

    const d2 = await app.inject({ method: "POST", url: "/api/mcp/auth/discover", headers: auth, payload: { serverUrl: apiSrv.mcpUrl } });
    expect(d2.json().authRequired).toBe(true);
    expect(d2.json().oauth).toBeUndefined();
    expect(d2.json().suggestedAuthTypes).toContain("api_key");

    await Promise.all([app.close(), oauthSrv.close(), apiSrv.close()]);
  });

  it("completes OAuth 2.1 PKCE + DCR, executes tools, rotates refresh tokens & handles revocation", async () => {
    const oauthSrv = await startMockMcpServer({ name: "oauth-mcp", auth: { type: "none" }, enableOAuth: true });
    const { app, db, authHeaderFor } = await bootMcpTestApp();
    const auth = authHeaderFor("u1");

    const createRes = await app.inject({ method: "POST", url: "/api/mcp/servers", headers: auth, payload: { name: "OAuthApp", serverUrl: oauthSrv.mcpUrl, authType: "oauth2_1" } });
    const srvId = createRes.json().server.id;

    const startRes = await app.inject({ method: "POST", url: "/api/mcp/auth/oauth/start", headers: auth, payload: { connectionId: srvId } });
    expect(startRes.statusCode).toBe(200);
    const authorizeUrl = startRes.json().authorizationUrl;
    expect(authorizeUrl).toContain("code_challenge_method=S256");

    const authRedirect = await fetch(authorizeUrl, { redirect: "manual" });
    const loc = new URL(authRedirect.headers.get("location")!);
    const cbRes = await app.inject({ method: "GET", url: `/api/mcp/auth/oauth/callback?code=${encodeURIComponent(loc.searchParams.get("code")!)}&state=${encodeURIComponent(loc.searchParams.get("state")!)}&format=json` });
    expect(cbRes.statusCode).toBe(200);
    expect(cbRes.json().server.connectionStatus).toBe("TOOLS_AVAILABLE");
    expect(JSON.stringify(cbRes.json())).not.toContain("oauth_access_1");
    expect(JSON.stringify(cbRes.json())).not.toContain("oauth_refresh_1");

    const details = await app.inject({ method: "GET", url: `/api/mcp/servers/${srvId}`, headers: auth });
    const toolId = details.json().tools.find((t: { tool_name: string }) => t.tool_name === "search_items").id;
    const exec1 = await app.inject({ method: "POST", url: `/api/mcp/tools/${toolId}/execute`, headers: auth, payload: { arguments: { query: "hello" } } });
    expect(exec1.statusCode).toBe(200);
    expect(exec1.json().resultText).toContain("hello");

    oauthSrv.expireAccess();
    const [r1, r2] = await Promise.all([
      app.inject({ method: "POST", url: `/api/mcp/tools/${toolId}/execute`, headers: auth, payload: { arguments: { query: "r1" } } }),
      app.inject({ method: "POST", url: `/api/mcp/tools/${toolId}/execute`, headers: auth, payload: { arguments: { query: "r2" } } }),
    ]);
    expect(r1.statusCode).toBe(200);
    expect(r2.statusCode).toBe(200);
    expect(oauthSrv.getRefreshCount()).toBe(1);

    oauthSrv.revokeRefresh();
    const revRes = await app.inject({ method: "POST", url: "/api/mcp/auth/refresh", headers: auth, payload: { connectionId: srvId } });
    expect(revRes.statusCode).toBe(401);
    const statusAfter = await app.inject({ method: "GET", url: `/api/mcp/servers/${srvId}`, headers: auth });
    expect(statusAfter.json().server.connectionStatus).toBe("REAUTHORIZATION_REQUIRED");

    await Promise.all([app.close(), oauthSrv.close()]);
  }, 20_000);
});
