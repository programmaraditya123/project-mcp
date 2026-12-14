import type { OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import type { OAuthClientInformationMixed, OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";
import type { SqlQueryFn } from "../../config/db.js";
import type { CredentialCrypto } from "./mcp.crypto.js";
import { findOAuthTokens, upsertOAuthTokens } from "./mcp.oauth.repo.js";
import type { McpAuthCredentials, McpServerRecord } from "./mcp.types.js";

export interface DbOAuthProviderDeps {
  query: SqlQueryFn;
  crypto: CredentialCrypto;
  redirectUri: string;
  server: McpServerRecord;
  staticCreds: McpAuthCredentials | null;
  stateValue?: string;
  initialCodeVerifier?: string;
  onRedirect?: (url: URL) => void;
  onVerifier?: (verifier: string) => void;
}

/** DB-backed OAuthClientProvider for MCP SDK Authorization Code + PKCE S256 & DCR. */
export function createDbOAuthProvider(deps: DbOAuthProviderDeps): OAuthClientProvider {
  let activeVerifier = deps.initialCodeVerifier ?? "";
  const loadRow = () => findOAuthTokens(deps.query, deps.server.id, deps.server.user_id);

  return {
    get redirectUrl() { return deps.redirectUri; },
    get clientMetadata() {
      return {
        client_name: "Project-MCP Universal Client",
        redirect_uris: [deps.redirectUri],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: deps.staticCreds?.oauthClientSecret ? "client_secret_post" : "none",
        scope: deps.staticCreds?.oauthScope || undefined,
      };
    },
    ...(deps.stateValue ? { state: () => deps.stateValue! } : {}),
    async clientInformation() {
      const row = await loadRow();
      const stored = row?.encrypted_client_info ? deps.crypto.decryptJson<OAuthClientInformationMixed>(row.encrypted_client_info, row.encryption_version) : null;
      if (stored?.client_id) return stored;
      return deps.staticCreds?.oauthClientId
        ? { client_id: deps.staticCreds.oauthClientId, ...(deps.staticCreds.oauthClientSecret ? { client_secret: deps.staticCreds.oauthClientSecret } : {}) }
        : undefined;
    },
    async saveClientInformation(info) {
      const row = await loadRow();
      const enc = deps.crypto.encryptJson(info);
      await upsertOAuthTokens(deps.query, { connectionId: deps.server.id, userId: deps.server.user_id, accessToken: row?.encrypted_access_token ?? null, refreshToken: row?.encrypted_refresh_token ?? null, clientInfo: enc.ciphertext, version: enc.version, tokenType: row?.token_type ?? "Bearer", scopes: row?.scopes ?? null, expiresAt: row?.expires_at ? new Date(row.expires_at) : null });
    },
    async tokens(): Promise<OAuthTokens | undefined> {
      const row = await loadRow();
      const accessToken = row?.encrypted_access_token ? deps.crypto.decryptText(row.encrypted_access_token, row.encryption_version) : null;
      if (!accessToken) return undefined;
      const refreshToken = row?.encrypted_refresh_token ? deps.crypto.decryptText(row.encrypted_refresh_token, row.encryption_version) : null;
      const expiresIn = row?.expires_at ? Math.max(0, Math.floor((new Date(row.expires_at).getTime() - Date.now()) / 1000)) : undefined;
      return { access_token: accessToken, token_type: row?.token_type || "Bearer", ...(refreshToken ? { refresh_token: refreshToken } : {}), ...(expiresIn !== undefined ? { expires_in: expiresIn } : {}), ...(row?.scopes ? { scope: row.scopes } : {}) };
    },
    async saveTokens(tokens) {
      const row = await loadRow();
      const encAccess = deps.crypto.encryptText(tokens.access_token);
      const encRefresh = tokens.refresh_token ? deps.crypto.encryptText(tokens.refresh_token).ciphertext : (row?.encrypted_refresh_token ?? null);
      const expiresAt = typeof tokens.expires_in === "number" ? new Date(Date.now() + tokens.expires_in * 1000) : null;
      await upsertOAuthTokens(deps.query, { connectionId: deps.server.id, userId: deps.server.user_id, accessToken: encAccess.ciphertext, refreshToken: encRefresh, clientInfo: row?.encrypted_client_info ?? null, version: encAccess.version, tokenType: tokens.token_type || "Bearer", scopes: tokens.scope ?? row?.scopes ?? null, expiresAt });
    },
    redirectToAuthorization(url) {
      if (deps.onRedirect) { deps.onRedirect(url); return; }
      throw Object.assign(new Error("OAuth interactive authorization required"), { statusCode: 401, code: "REAUTHORIZATION_REQUIRED" });
    },
    saveCodeVerifier(v) { activeVerifier = v; deps.onVerifier?.(v); },
    codeVerifier() { return activeVerifier; },
    async invalidateCredentials(scope) {
      if (scope === "verifier") { activeVerifier = ""; return; }
      await deps.query(scope === "tokens" ? `UPDATE mcp_oauth_tokens SET encrypted_access_token=NULL, encrypted_refresh_token=NULL, expires_at=NULL WHERE connection_id=$1 AND user_id=$2` : `DELETE FROM mcp_oauth_tokens WHERE connection_id=$1 AND user_id=$2`, [deps.server.id, deps.server.user_id]);
    },
  };
}
