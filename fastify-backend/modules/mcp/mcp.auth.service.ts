import type { SqlQueryFn } from "../../config/db.js";
import type { AppEnv } from "../../config/env.js";
import { discoverServerAuth } from "./mcp.auth.discovery.js";
import { getAuthProvider } from "./mcp.auth.providers.js";
import type { AuthProviderHelpers, DecryptedOAuthState, McpAuthContext, ResolvedTransportAuth } from "./mcp.auth.types.js";
import { deleteAllConnectionAuth, findEncryptedCredentials, listAuthedConnectionIds, upsertEncryptedCredentials } from "./mcp.credentials.repo.js";
import { createCredentialCrypto } from "./mcp.crypto.js";
import { checkBearerJwtExpiry, createJwtSignerService } from "./mcp.jwt.service.js";
import { createDbOAuthProvider } from "./mcp.oauth.provider.js";
import { findOAuthTokens } from "./mcp.oauth.repo.js";
import { createOAuthService } from "./mcp.oauth.service.js";
import type { createSsrfGuard } from "./mcp.ssrf.js";
import type { McpAuthCredentials, McpAuthType, McpServerRecord } from "./mcp.types.js";

/** Pluggable MCP authentication service (API Key, Basic, Custom Headers, JWT, OAuth 2.1). */
export function createMcpAuthService(query: SqlQueryFn, env: AppEnv, ssrfGuard: ReturnType<typeof createSsrfGuard>) {
  const crypto = createCredentialCrypto(env);
  const jwtSigner = createJwtSignerService();
  const redirectUri = env.MCP_OAUTH_REDIRECT_URI || `${env.FASTIFY_PUBLIC_URL || "http://localhost:4000"}/api/mcp/auth/oauth/callback`;

  const loadStaticCreds = async (id: string, userId: string): Promise<McpAuthCredentials | null> => {
    const row = await findEncryptedCredentials(query, id, userId);
    return row ? crypto.decryptJson<McpAuthCredentials>(row.encrypted_credentials, row.encryption_version) : null;
  };
  const loadOAuthState = async (id: string, userId: string): Promise<DecryptedOAuthState | null> => {
    const row = await findOAuthTokens(query, id, userId);
    if (!row) return null;
    return { accessToken: crypto.decryptText(row.encrypted_access_token, row.encryption_version), refreshToken: crypto.decryptText(row.encrypted_refresh_token, row.encryption_version), clientInfo: row.encrypted_client_info ? crypto.decryptJson(row.encrypted_client_info, row.encryption_version) : null, tokenType: row.token_type, scopes: row.scopes, expiresAt: row.expires_at ? new Date(row.expires_at) : null };
  };

  const oauthService = createOAuthService({ query, crypto, ssrfGuard, redirectUri, loadStaticCreds });
  const buildHelpers = (staticCreds: McpAuthCredentials | null): AuthProviderHelpers => ({
    signJwt: jwtSigner.signConnectionJwt, checkJwtExpiry: checkBearerJwtExpiry,
    createOAuthProvider: (server, opts) => createDbOAuthProvider({ query, crypto, redirectUri, server, staticCreds, ...opts }),
  });

  const resolveTransportAuth = async (server: McpServerRecord): Promise<ResolvedTransportAuth> => {
    const credentials = await loadStaticCreds(server.id, server.user_id);
    let oauthTokens = server.auth_type === "oauth2_1" ? await loadOAuthState(server.id, server.user_id) : null;
    if (server.auth_type === "oauth2_1" && oauthTokens?.expiresAt && oauthTokens.expiresAt.getTime() - 30_000 <= Date.now()) {
      if (await oauthService.refreshOAuthTokens(server)) oauthTokens = await loadOAuthState(server.id, server.user_id);
    }
    const ctx: McpAuthContext = { server, credentials, oauthTokens };
    return getAuthProvider(server.auth_type).resolveTransportAuth(ctx, buildHelpers(credentials));
  };

  return {
    discoverAuth: (serverUrl: string) => discoverServerAuth(serverUrl, ssrfGuard),
    saveCredentials: async (userId: string, connectionId: string, authType: McpAuthType, credentials: McpAuthCredentials) => {
      getAuthProvider(authType).validateCredentials?.(credentials);
      jwtSigner.invalidateSignedJwt(connectionId);
      const enc = crypto.encryptJson(credentials);
      await upsertEncryptedCredentials(query, { connectionId, userId, encrypted: enc.ciphertext, version: enc.version });
    },
    resolveTransportAuth,
    summarizeServer: async (server: McpServerRecord, authedIds?: Set<string>) => {
      const credentials = await loadStaticCreds(server.id, server.user_id);
      const oauthTokens = server.auth_type === "oauth2_1" ? await loadOAuthState(server.id, server.user_id) : null;
      return { hasCredentials: server.auth_type === "none" ? true : Boolean(authedIds?.has(server.id) || credentials || oauthTokens?.accessToken), authSummary: getAuthProvider(server.auth_type).summarize({ server, credentials, oauthTokens }) };
    },
    listAuthedIds: (userId: string) => listAuthedConnectionIds(query, userId),
    removeAuth: async (connectionId: string, userId: string) => { jwtSigner.invalidateSignedJwt(connectionId); await deleteAllConnectionAuth(query, connectionId, userId); },
    startOAuth: oauthService.startOAuthFlow,
    handleOAuthCallback: oauthService.handleOAuthCallback,
    refreshOAuth: oauthService.refreshOAuthTokens,
    refreshOAuthById: oauthService.refreshOAuthById,
  };
}

export type McpAuthService = ReturnType<typeof createMcpAuthService>;
