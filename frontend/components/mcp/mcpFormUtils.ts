import type { McpAuthInput, McpAuthType } from "@/types/mcp.types";

export interface AuthFormState {
  headerName: string; headerPrefix: string; apiKey: string;
  jwtToken: string; jwtAlg: "HS256" | "RS256" | "ES256"; jwtSecret: string;
  jwtIss: string; jwtSub: string; jwtAud: string; jwtExp: string; jwtKid: string;
  username: string; password: string; customHeadersRaw: string;
  oauthClientId: string; oauthClientSecret: string; oauthScope: string;
}

export const DEFAULT_AUTH_STATE: AuthFormState = {
  headerName: "Authorization", headerPrefix: "Bearer", apiKey: "", jwtToken: "", jwtAlg: "HS256",
  jwtSecret: "", jwtIss: "", jwtSub: "", jwtAud: "", jwtExp: "300", jwtKid: "", username: "", password: "",
  customHeadersRaw: "", oauthClientId: "", oauthClientSecret: "", oauthScope: "",
};

/** Build typed credentials payload for the chosen MCP authentication mode. */
export function buildMcpCredentialsPayload(authType: McpAuthType, s: AuthFormState): McpAuthInput | undefined {
  if (authType === "none") return undefined;
  if (authType === "api_key" && s.apiKey) {
    return { headerName: s.headerName || "Authorization", headerPrefix: s.headerPrefix, apiKey: s.apiKey };
  }
  if (authType === "jwt_bearer" && s.jwtToken) return { jwtToken: s.jwtToken };
  if (authType === "jwt_sign" && s.jwtSecret) {
    return {
      jwtSign: {
        algorithm: s.jwtAlg, secretOrPrivateKey: s.jwtSecret, issuer: s.jwtIss, subject: s.jwtSub,
        audience: s.jwtAud, expiresInSeconds: Number(s.jwtExp) || 300, ...(s.jwtKid ? { keyId: s.jwtKid } : {}),
      },
    };
  }
  if (authType === "basic" && s.username && s.password) return { username: s.username, password: s.password };
  if (authType === "custom_headers" && s.customHeadersRaw.trim()) {
    return { customHeaders: JSON.parse(s.customHeadersRaw) as Record<string, string> };
  }
  if (authType === "oauth2_1" && (s.oauthClientId || s.oauthScope)) {
    return {
      ...(s.oauthClientId ? { oauthClientId: s.oauthClientId } : {}),
      ...(s.oauthClientSecret ? { oauthClientSecret: s.oauthClientSecret } : {}),
      ...(s.oauthScope ? { oauthScope: s.oauthScope } : {}),
    };
  }
  return undefined;
}
