import { discoverOAuthServerInfo, extractWWWAuthenticateParams } from "@modelcontextprotocol/sdk/client/auth.js";
import type { FetchLike } from "@modelcontextprotocol/sdk/shared/transport.js";
import type { AuthDiscoveryResult } from "./mcp.auth.types.js";
import type { createSsrfGuard } from "./mcp.ssrf.js";
import type { McpAuthType } from "./mcp.types.js";

/** Wrap native fetch with SSRF validation, hop-safe redirect checks, and timeouts. */
export function createSsrfSafeFetch(ssrfGuard: ReturnType<typeof createSsrfGuard>, timeoutMs = 10_000): FetchLike {
  return async (input: string | URL, init?: RequestInit): Promise<Response> => {
    let currentUrl = await ssrfGuard.assertSafeUrl(typeof input === "string" ? input : input.toString());
    for (let hops = 0; hops < 4; hops++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(currentUrl, { ...init, redirect: "manual", signal: init?.signal ?? controller.signal });
        const location = res.headers.get("location");
        if (res.status >= 300 && res.status < 400 && location) {
          currentUrl = await ssrfGuard.assertSafeRedirect(currentUrl, location);
          continue;
        }
        return res;
      } finally {
        clearTimeout(timer);
      }
    }
    throw Object.assign(new Error("Too many HTTP redirects from MCP server"), { statusCode: 502, code: "CONNECTION_FAILED" });
  };
}

function inferManualSuggestions(wwwAuth: string): McpAuthType[] {
  const lower = wwwAuth.toLowerCase();
  if (lower.startsWith("basic")) return ["basic", "custom_headers"];
  if (lower.startsWith("bearer")) return ["oauth2_1", "jwt_bearer", "api_key"];
  return ["api_key", "custom_headers", "jwt_bearer", "basic", "oauth2_1"];
}

/** Probe a remote MCP URL to detect authentication requirements without assuming every 401 is OAuth. */
export async function discoverServerAuth(rawUrl: string, ssrfGuard: ReturnType<typeof createSsrfGuard>): Promise<AuthDiscoveryResult> {
  const safeUrl = await ssrfGuard.assertSafeUrl(rawUrl);
  const safeFetch = createSsrfSafeFetch(ssrfGuard, 8_000);
  const res = await safeFetch(safeUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "probe", version: "1.0" } } }),
  }).catch((err) => {
    throw Object.assign(new Error(err instanceof Error ? err.message : "MCP server unreachable"), { statusCode: 502, code: "SERVER_UNAVAILABLE" });
  });

  if (res.ok) {
    return { serverUrl: safeUrl.toString(), authRequired: false, statusCode: res.status, challengeType: null, suggestedAuthTypes: ["none"], message: "Server accepted unauthenticated MCP initialization" };
  }
  const wwwAuth = res.headers.get("www-authenticate") ?? "";
  const challengeType = wwwAuth ? wwwAuth.split(/\s+/)[0] : null;
  const { resourceMetadataUrl } = extractWWWAuthenticateParams(res);
  let oauthInfo: Awaited<ReturnType<typeof discoverOAuthServerInfo>> | null = null;
  try {
    oauthInfo = await discoverOAuthServerInfo(safeUrl, { resourceMetadataUrl, fetchFn: safeFetch });
  } catch { /* Non-OAuth servers commonly return 404/non-JSON here */ }

  const hasOAuth = Boolean(oauthInfo?.authorizationServerMetadata?.authorization_endpoint);
  const suggestedAuthTypes: McpAuthType[] = hasOAuth
    ? ["oauth2_1", ...inferManualSuggestions(wwwAuth).filter((t) => t !== "oauth2_1")]
    : inferManualSuggestions(wwwAuth);

  return {
    serverUrl: safeUrl.toString(), authRequired: res.status === 401 || res.status === 403, statusCode: res.status, challengeType, suggestedAuthTypes,
    ...(hasOAuth && oauthInfo?.authorizationServerMetadata ? {
      oauth: {
        resourceMetadataUrl: resourceMetadataUrl?.toString(),
        authorizationEndpoint: oauthInfo.authorizationServerMetadata.authorization_endpoint?.toString(),
        tokenEndpoint: oauthInfo.authorizationServerMetadata.token_endpoint?.toString(),
        registrationEndpoint: oauthInfo.authorizationServerMetadata.registration_endpoint?.toString(),
        scopesSupported: oauthInfo.authorizationServerMetadata.scopes_supported,
        supportsDcr: Boolean(oauthInfo.authorizationServerMetadata.registration_endpoint),
      },
    } : {}),
    message: hasOAuth ? "OAuth 2.1 authorization server metadata discovered" : `Server responded HTTP ${res.status}; choose the matching authentication mode`,
  };
}
