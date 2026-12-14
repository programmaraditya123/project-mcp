import type { McpAuthProvider } from "./mcp.auth.types.js";
import type { McpAuthType } from "./mcp.types.js";

const BLOCKED_HEADERS = new Set(["host", "content-length", "transfer-encoding", "connection", "upgrade"]);
const err = (msg: string, code: string, statusCode = 400) => Object.assign(new Error(msg), { statusCode, code });

function sanitizeHeaders(input: Record<string, string> | undefined, target: Record<string, string>) {
  if (!input) return;
  for (const [k, v] of Object.entries(input)) {
    const key = k.trim();
    if (!key || /[\r\n\0:]/.test(key) || /[\r\n\0]/.test(v) || BLOCKED_HEADERS.has(key.toLowerCase())) throw err(`Invalid or unsafe HTTP header: ${key}`, "INVALID_CREDENTIALS");
    target[key] = v;
  }
}

const PROVIDERS: Record<McpAuthType, McpAuthProvider> = {
  none: { type: "none", resolveTransportAuth: async () => ({ headers: {} }), summarize: () => "Public (No Authentication)" },
  api_key: {
    type: "api_key",
    validateCredentials: (c) => { if (!c.apiKey) throw err("API key is required", "INVALID_CREDENTIALS"); },
    resolveTransportAuth: async ({ credentials }) => {
      if (!credentials?.apiKey) throw err("API key credentials missing", "AUTHENTICATION_FAILED", 401);
      const h = credentials.headerName?.trim() || "Authorization";
      const p = credentials.headerPrefix !== undefined ? credentials.headerPrefix.trim() : (h.toLowerCase() === "authorization" ? "Bearer" : "");
      const headers: Record<string, string> = {};
      sanitizeHeaders({ [h]: p ? `${p} ${credentials.apiKey}` : credentials.apiKey, ...credentials.extraHeaders }, headers);
      return { headers };
    },
    summarize: ({ credentials }) => `API Key (${credentials?.headerName || "Authorization"})`,
  },
  basic: {
    type: "basic",
    validateCredentials: (c) => { if (!c.username || !c.password) throw err("Username and password required", "INVALID_CREDENTIALS"); },
    resolveTransportAuth: async ({ credentials }) => {
      if (!credentials?.username || !credentials?.password) throw err("Basic credentials missing", "AUTHENTICATION_FAILED", 401);
      return { headers: { Authorization: `Basic ${Buffer.from(`${credentials.username}:${credentials.password}`, "utf8").toString("base64")}` } };
    },
    summarize: ({ credentials }) => `Basic (${credentials?.username ?? "configured"})`,
  },
  custom_headers: {
    type: "custom_headers",
    validateCredentials: (c) => { if (!c.customHeaders || !Object.keys(c.customHeaders).length) throw err("Custom headers required", "INVALID_CREDENTIALS"); sanitizeHeaders(c.customHeaders, {}); },
    resolveTransportAuth: async ({ credentials }) => {
      if (!credentials?.customHeaders) throw err("Custom headers missing", "AUTHENTICATION_FAILED", 401);
      const headers: Record<string, string> = {}; sanitizeHeaders(credentials.customHeaders, headers);
      return { headers };
    },
    summarize: ({ credentials }) => `Custom Headers (${Object.keys(credentials?.customHeaders ?? {}).length})`,
  },
  jwt_bearer: {
    type: "jwt_bearer",
    validateCredentials: (c) => { if (!c.jwtToken) throw err("JWT token is required", "INVALID_JWT"); },
    resolveTransportAuth: async ({ credentials }, helpers) => {
      if (!credentials?.jwtToken) throw err("JWT token missing", "AUTHENTICATION_FAILED", 401);
      helpers.checkJwtExpiry(credentials.jwtToken);
      return { headers: { Authorization: `Bearer ${credentials.jwtToken}` } };
    },
    summarize: () => "JWT (User Token)",
  },
  jwt_sign: {
    type: "jwt_sign",
    validateCredentials: (c) => { if (!c.jwtSign) throw err("JWT signing configuration required", "INVALID_JWT"); },
    resolveTransportAuth: async ({ server, credentials }, helpers) => {
      if (!credentials?.jwtSign) throw err("JWT signing config missing", "AUTHENTICATION_FAILED", 401);
      return { headers: { Authorization: `Bearer ${await helpers.signJwt(server.id, credentials.jwtSign)}` } };
    },
    summarize: ({ credentials }) => `Signed JWT (${credentials?.jwtSign?.algorithm ?? "HS256"})`,
  },
  oauth2_1: {
    type: "oauth2_1",
    resolveTransportAuth: async ({ oauthTokens }) => {
      if (!oauthTokens?.accessToken) throw err("OAuth authorization required; click Reconnect", "REAUTHORIZATION_REQUIRED", 401);
      return { headers: { Authorization: `${oauthTokens.tokenType || "Bearer"} ${oauthTokens.accessToken}` } };
    },
    summarize: ({ oauthTokens }) => (oauthTokens?.accessToken ? "OAuth 2.1 (Authorized)" : "OAuth 2.1 (Authorization Needed)"),
  },
};

/** Resolve pluggable authentication provider by authType. */
export const getAuthProvider = (type: McpAuthType): McpAuthProvider => PROVIDERS[type] ?? PROVIDERS.none;
