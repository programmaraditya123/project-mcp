import type { OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import type { OAuthClientInformationMixed } from "@modelcontextprotocol/sdk/shared/auth.js";
import type { McpAuthCredentials, McpAuthType, McpServerRecord } from "./mcp.types.js";

export interface DecryptedOAuthState {
  accessToken: string | null;
  refreshToken: string | null;
  clientInfo: OAuthClientInformationMixed | null;
  tokenType: string;
  scopes: string | null;
  expiresAt: Date | null;
}

export interface McpAuthContext {
  server: McpServerRecord;
  credentials: McpAuthCredentials | null;
  oauthTokens: DecryptedOAuthState | null;
}

export interface AuthProviderHelpers {
  signJwt: (connectionId: string, cfg: NonNullable<McpAuthCredentials["jwtSign"]>) => Promise<string>;
  checkJwtExpiry: (token: string) => void;
  createOAuthProvider: (server: McpServerRecord, opts?: { onRedirect?: (url: URL) => void; codeVerifier?: string }) => OAuthClientProvider;
}

export interface ResolvedTransportAuth {
  headers: Record<string, string>;
  authProvider?: OAuthClientProvider;
}

export interface McpAuthProvider {
  readonly type: McpAuthType;
  validateCredentials?: (creds: McpAuthCredentials) => void;
  resolveTransportAuth: (ctx: McpAuthContext, helpers: AuthProviderHelpers) => Promise<ResolvedTransportAuth>;
  summarize: (ctx: McpAuthContext) => string;
}

export interface OAuthDiscoveryDetails {
  resourceMetadataUrl?: string;
  authorizationEndpoint?: string;
  tokenEndpoint?: string;
  registrationEndpoint?: string;
  scopesSupported?: string[];
  supportsDcr: boolean;
}

export interface AuthDiscoveryResult {
  serverUrl: string;
  authRequired: boolean;
  statusCode: number;
  challengeType: string | null;
  suggestedAuthTypes: McpAuthType[];
  oauth?: OAuthDiscoveryDetails;
  message: string;
}
