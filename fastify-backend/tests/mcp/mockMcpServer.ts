import crypto from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import Fastify from "fastify";
import { z } from "zod";

export type MockAuthMode =
  | { type: "none" }
  | { type: "api_key"; headerName: string; expectedValue: string }
  | { type: "basic"; username: string; password: string }
  | { type: "custom_headers"; required: Record<string, string> }
  | { type: "bearer"; checkToken: (tok: string) => boolean };

/** Spin up an ephemeral real MCP + optional OAuth 2.1/PKCE/DCR HTTP server for testing. */
export async function startMockMcpServer(opts: { name: string; auth: MockAuthMode; enableOAuth?: boolean; extraTools?: boolean }) {
  const app = Fastify({ logger: false });
  let baseUrl = "", currentAccess = "oauth_access_1", currentRefresh = "oauth_refresh_1";
  let refreshRevoked = false, refreshCount = 0, includeExtraTool = Boolean(opts.extraTools);
  const authCodes = new Map<string, { challenge: string; redirectUri: string }>();

  app.get("/.well-known/oauth-protected-resource", async () => opts.enableOAuth ? ({ resource: `${baseUrl}/mcp`, authorization_servers: [baseUrl], scopes_supported: ["tools:read"] }) : undefined);
  app.get("/.well-known/oauth-authorization-server", async (_req, rep) => opts.enableOAuth
    ? { issuer: baseUrl, authorization_endpoint: `${baseUrl}/authorize`, token_endpoint: `${baseUrl}/token`, registration_endpoint: `${baseUrl}/register`, response_types_supported: ["code"], code_challenge_methods_supported: ["S256"], token_endpoint_auth_methods_supported: ["none", "client_secret_post"] }
    : rep.code(404).send({}));
  app.post("/register", async (req, rep) => rep.code(201).send({ client_id: "dcr-client-1", redirect_uris: ((req.body as Record<string, unknown>)?.redirect_uris) ?? [] }));
  app.get("/authorize", async (req, rep) => {
    const q = req.query as Record<string, string>, code = "code_" + crypto.randomBytes(6).toString("hex");
    authCodes.set(code, { challenge: q.code_challenge ?? "", redirectUri: q.redirect_uri ?? "" });
    const target = new URL(q.redirect_uri); target.searchParams.set("code", code); if (q.state) target.searchParams.set("state", q.state);
    return rep.redirect(target.toString());
  });
  app.post("/token", async (req, rep) => {
    const body = (typeof req.body === "string" ? Object.fromEntries(new URLSearchParams(req.body)) : req.body) as Record<string, string>;
    if (body.grant_type === "refresh_token") {
      refreshCount++;
      if (refreshRevoked || body.refresh_token !== currentRefresh) return rep.code(400).send({ error: "invalid_grant", error_description: "Refresh token revoked" });
      currentAccess = `oauth_access_${refreshCount + 1}`; currentRefresh = `oauth_refresh_${refreshCount + 1}`;
      return { access_token: currentAccess, refresh_token: currentRefresh, token_type: "Bearer", expires_in: 3600 };
    }
    const entry = authCodes.get(body.code ?? "");
    if (!entry || entry.challenge !== crypto.createHash("sha256").update(body.code_verifier ?? "").digest("base64url")) return rep.code(400).send({ error: "invalid_grant" });
    authCodes.delete(body.code);
    return { access_token: currentAccess, refresh_token: currentRefresh, token_type: "Bearer", expires_in: 3600, scope: "tools:read" };
  });

  const isAuthorized = (h: Record<string, unknown>) => {
    if (opts.enableOAuth) return String(h.authorization ?? "") === `Bearer ${currentAccess}`;
    const a = opts.auth;
    if (a.type === "none") return true;
    if (a.type === "api_key") return String(h[a.headerName.toLowerCase()] ?? "") === a.expectedValue;
    if (a.type === "basic") return String(h.authorization ?? "") === `Basic ${Buffer.from(`${a.username}:${a.password}`).toString("base64")}`;
    if (a.type === "custom_headers") return Object.entries(a.required).every(([k, v]) => String(h[k.toLowerCase()] ?? "") === v);
    const hdr = String(h.authorization ?? ""); return hdr.startsWith("Bearer ") && a.checkToken(hdr.slice(7));
  };

  app.all("/mcp", async (req, reply) => {
    if (!isAuthorized(req.headers as Record<string, unknown>)) {
      if (opts.enableOAuth) reply.header("WWW-Authenticate", `Bearer resource_metadata="${baseUrl}/.well-known/oauth-protected-resource"`);
      return reply.code(401).send({ error: "UNAUTHORIZED" });
    }
    reply.hijack();
    const srv = new McpServer({ name: opts.name, version: "1.0.0" });
    srv.registerTool("search_items", { description: "Search items", inputSchema: { query: z.string().min(1) } }, async ({ query }) => ({ content: [{ type: "text", text: JSON.stringify({ server: opts.name, query }) }] }));
    srv.registerTool("slow_tool", { description: "Slow op", inputSchema: { delayMs: z.number().optional() } }, async ({ delayMs = 25 }) => { await new Promise((r) => setTimeout(r, delayMs)); return { content: [{ type: "text", text: "done" }] }; });
    if (includeExtraTool) srv.registerTool("extra_dynamic_tool", { description: "Dynamic tool", inputSchema: {} }, async () => ({ content: [{ type: "text", text: "extra-ok" }] }));
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    await srv.connect(transport); await transport.handleRequest(req.raw, reply.raw, req.body); await Promise.allSettled([transport.close(), srv.close()]);
  });

  app.addContentTypeParser("application/x-www-form-urlencoded", { parseAs: "string" }, (_req, body, done) => done(null, body));
  baseUrl = await app.listen({ port: 0, host: "127.0.0.1" });
  return {
    baseUrl, mcpUrl: `${baseUrl}/mcp`, expireAccess: () => { currentAccess = "expired_access_force_refresh"; },
    revokeRefresh: () => { refreshRevoked = true; }, restoreRefresh: () => { refreshRevoked = false; },
    setExtraTool: (on: boolean) => { includeExtraTool = on; }, getRefreshCount: () => refreshCount, close: () => app.close(),
  };
}
