import crypto from "node:crypto";
import { auth } from "@modelcontextprotocol/sdk/client/auth.js";
import type { SqlQueryFn } from "../../config/db.js";
import { createSsrfSafeFetch } from "./mcp.auth.discovery.js";
import type { CredentialCrypto } from "./mcp.crypto.js";
import { createDbOAuthProvider } from "./mcp.oauth.provider.js";
import { createOAuthRefresher } from "./mcp.oauth.refresh.js";
import { consumeOAuthSession, createOAuthSession } from "./mcp.oauth.repo.js";
import { findServerByIdAndUser, updateServerStatus } from "./mcp.repository.js";
import type { createSsrfGuard } from "./mcp.ssrf.js";
import type { McpAuthCredentials } from "./mcp.types.js";

export interface OAuthServiceDeps {
  query: SqlQueryFn;
  crypto: CredentialCrypto;
  ssrfGuard: ReturnType<typeof createSsrfGuard>;
  redirectUri: string;
  loadStaticCreds: (connectionId: string, userId: string) => Promise<McpAuthCredentials | null>;
}

const hashState = (state: string) => crypto.createHash("sha256").update(state).digest("hex");

/** Orchestrate OAuth 2.1 Authorization Code + PKCE S256 start, callback, and single-flight refresh. */
export function createOAuthService(deps: OAuthServiceDeps) {
  const safeFetch = createSsrfSafeFetch(deps.ssrfGuard);
  const refreshOAuthTokens = createOAuthRefresher({ query: deps.query, crypto: deps.crypto, redirectUri: deps.redirectUri, safeFetch, loadStaticCreds: deps.loadStaticCreds });

  const startOAuthFlow = async (userId: string, connectionId: string, scope?: string) => {
    const server = await findServerByIdAndUser(deps.query, connectionId, userId);
    if (!server) throw Object.assign(new Error("MCP server not found"), { statusCode: 404, code: "SERVER_NOT_FOUND" });
    await deps.ssrfGuard.assertSafeUrl(server.server_url);
    const staticCreds = await deps.loadStaticCreds(connectionId, userId);
    const rawState = crypto.randomBytes(32).toString("base64url");
    let capturedUrl: URL | null = null;
    let capturedVerifier = "";
    const provider = createDbOAuthProvider({
      query: deps.query, crypto: deps.crypto, redirectUri: deps.redirectUri, server, staticCreds,
      stateValue: rawState, onRedirect: (u) => { capturedUrl = u; }, onVerifier: (v) => { capturedVerifier = v; },
    });
    const outcome = await auth(provider, { serverUrl: server.server_url, scope: scope || staticCreds?.oauthScope, fetchFn: safeFetch });
    if (outcome === "AUTHORIZED") return { alreadyAuthorized: true, authorizationUrl: null };
    if (!capturedUrl || !capturedVerifier) throw Object.assign(new Error("OAuth server did not issue an authorization URL"), { statusCode: 502, code: "AUTHENTICATION_FAILED" });
    const encVerifier = deps.crypto.encryptText(capturedVerifier);
    await createOAuthSession(deps.query, { userId, connectionId, stateHash: hashState(rawState), encryptedCodeVerifier: encVerifier.ciphertext, redirectUri: deps.redirectUri, expiresAt: new Date(Date.now() + 10 * 60_000) });
    await updateServerStatus(deps.query, { id: connectionId, userId, status: "AUTHENTICATION", lastError: null });
    return { alreadyAuthorized: false, authorizationUrl: (capturedUrl as URL).toString() };
  };

  const handleOAuthCallback = async (params: { code?: string; state?: string; error?: string; errorDescription?: string }) => {
    if (!params.state) throw Object.assign(new Error("Missing OAuth state parameter"), { statusCode: 400, code: "AUTHENTICATION_FAILED" });
    const session = await consumeOAuthSession(deps.query, hashState(params.state));
    if (!session) throw Object.assign(new Error("OAuth session expired or invalid state"), { statusCode: 400, code: "AUTHENTICATION_FAILED" });
    if (params.error || !params.code) {
      const msg = params.errorDescription || params.error || "Authorization denied";
      await updateServerStatus(deps.query, { id: session.connection_id, userId: session.user_id, status: "AUTHENTICATION_FAILED", lastError: msg });
      throw Object.assign(new Error(msg), { statusCode: 400, code: "OAUTH_DENIED", connectionId: session.connection_id });
    }
    const server = await findServerByIdAndUser(deps.query, session.connection_id, session.user_id);
    if (!server) throw Object.assign(new Error("MCP server no longer exists"), { statusCode: 404, code: "SERVER_NOT_FOUND" });
    const verifier = deps.crypto.decryptText(session.encrypted_code_verifier) ?? "";
    const staticCreds = await deps.loadStaticCreds(server.id, server.user_id);
    const provider = createDbOAuthProvider({ query: deps.query, crypto: deps.crypto, redirectUri: session.redirect_uri, server, staticCreds, initialCodeVerifier: verifier });
    const result = await auth(provider, { serverUrl: server.server_url, authorizationCode: params.code, fetchFn: safeFetch });
    if (result !== "AUTHORIZED") throw Object.assign(new Error("Token exchange did not complete"), { statusCode: 401, code: "AUTHENTICATION_FAILED" });
    return { userId: session.user_id, connectionId: server.id };
  };

  const refreshOAuthById = async (userId: string, connectionId: string) => refreshOAuthTokens(
    (await findServerByIdAndUser(deps.query, connectionId, userId)) ?? (() => { throw Object.assign(new Error("MCP server not found"), { statusCode: 404, code: "SERVER_NOT_FOUND", expose: true }); })()
  );

  return { startOAuthFlow, handleOAuthCallback, refreshOAuthTokens, refreshOAuthById };
}
