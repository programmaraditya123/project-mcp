import { discoverOAuthServerInfo, refreshAuthorization, selectResourceURL } from "@modelcontextprotocol/sdk/client/auth.js";
import type { FetchLike } from "@modelcontextprotocol/sdk/shared/transport.js";
import type { SqlQueryFn } from "../../config/db.js";
import type { CredentialCrypto } from "./mcp.crypto.js";
import { createDbOAuthProvider } from "./mcp.oauth.provider.js";
import { updateServerStatus } from "./mcp.repository.js";
import type { McpAuthCredentials, McpServerRecord } from "./mcp.types.js";

export interface OAuthRefreshDeps {
  query: SqlQueryFn;
  crypto: CredentialCrypto;
  redirectUri: string;
  safeFetch: FetchLike;
  loadStaticCreds: (connectionId: string, userId: string) => Promise<McpAuthCredentials | null>;
}

/** Single-flight OAuth 2.1 refresh coordinator preventing concurrent token rotation races. */
export function createOAuthRefresher(deps: OAuthRefreshDeps) {
  const inFlightRefresh = new Map<string, Promise<boolean>>();

  return async function refreshOAuthTokens(server: McpServerRecord): Promise<boolean> {
    const key = `${server.user_id}:${server.id}`;
    const existing = inFlightRefresh.get(key);
    if (existing) return existing;

    const job = (async () => {
      const staticCreds = await deps.loadStaticCreds(server.id, server.user_id);
      const provider = createDbOAuthProvider({
        query: deps.query, crypto: deps.crypto, redirectUri: deps.redirectUri, server, staticCreds,
      });
      const tokens = await provider.tokens();
      const clientInformation = await provider.clientInformation();
      if (!tokens?.refresh_token || !clientInformation) {
        await updateServerStatus(deps.query, {
          id: server.id, userId: server.user_id, status: "REAUTHORIZATION_REQUIRED",
          lastError: "OAuth refresh token unavailable; reconnect required",
        });
        return false;
      }
      try {
        const info = await discoverOAuthServerInfo(server.server_url, { fetchFn: deps.safeFetch });
        const resource = await selectResourceURL(server.server_url, provider, info.resourceMetadata);
        const renewed = await refreshAuthorization(info.authorizationServerUrl, {
          metadata: info.authorizationServerMetadata, clientInformation,
          refreshToken: tokens.refresh_token, resource, fetchFn: deps.safeFetch,
        });
        await provider.saveTokens(renewed);
        return true;
      } catch (err) {
        await provider.invalidateCredentials?.("tokens");
        await updateServerStatus(deps.query, {
          id: server.id, userId: server.user_id, status: "REAUTHORIZATION_REQUIRED",
          lastError: err instanceof Error ? err.message : "OAuth refresh token revoked",
        });
        return false;
      }
    })().finally(() => inFlightRefresh.delete(key));

    inFlightRefresh.set(key, job);
    return job;
  };
}
