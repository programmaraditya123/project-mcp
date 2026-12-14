export type McpTransport = "streamable_http" | "sse";
export type McpAuthType = "none" | "oauth2_1" | "api_key" | "jwt_bearer" | "jwt_sign" | "basic" | "custom_headers";
export type McpConnectionStatus = "DISCONNECTED" | "CONNECTING" | "AUTHENTICATION" | "INITIALIZING" | "DISCOVERING_TOOLS" | "CONNECTED" | "TOOLS_AVAILABLE" | "AUTHENTICATION_FAILED" | "TOKEN_EXPIRED" | "REAUTHORIZATION_REQUIRED" | "CONNECTION_FAILED" | "SERVER_UNAVAILABLE" | "INITIALIZATION_FAILED" | "TOOL_DISCOVERY_FAILED";

export interface JwtSigningInput {
  algorithm: "HS256" | "RS256" | "ES256";
  secretOrPrivateKey: string;
  issuer: string;
  subject: string;
  audience: string;
  expiresInSeconds: number;
  keyId?: string;
}

export interface McpAuthInput {
  headerName?: string;
  headerPrefix?: string;
  apiKey?: string;
  extraHeaders?: Record<string, string>;
  jwtToken?: string;
  jwtSign?: JwtSigningInput;
  username?: string;
  password?: string;
  customHeaders?: Record<string, string>;
  oauthClientId?: string;
  oauthClientSecret?: string;
  oauthScope?: string;
}

export interface DiscoveredMcpTool {
  id: string;
  connection_id: string;
  tool_name: string;
  tool_title: string | null;
  description: string;
  input_schema: Record<string, unknown>;
  is_enabled: boolean;
}

export interface McpServerItem {
  id: string;
  name: string;
  description: string | null;
  serverUrl: string;
  transportType: McpTransport;
  authType: McpAuthType;
  connectionStatus: McpConnectionStatus;
  hasCredentials: boolean;
  authSummary: string;
  serverInfo: Record<string, unknown> | null;
  protocolVersion: string | null;
  toolCount: number;
  lastConnectedAt: string | null;
  lastError: string | null;
  createdAt: string;
}

export interface McpServerDetailsPayload {
  server: McpServerItem;
  tools: DiscoveredMcpTool[];
}

export interface AuthDiscoveryResult {
  serverUrl: string;
  authRequired: boolean;
  statusCode: number;
  challengeType: string | null;
  suggestedAuthTypes: McpAuthType[];
  oauth?: { authorizationEndpoint?: string; tokenEndpoint?: string; registrationEndpoint?: string; scopesSupported?: string[]; supportsDcr: boolean };
  message: string;
}

export interface CreateMcpServerPayload {
  name: string; description?: string; serverUrl: string; transportType: McpTransport;
  authType: McpAuthType; credentials?: McpAuthInput; autoConnect?: boolean;
}

export interface ExecuteMcpToolResponse {
  server: string; tool: string; resultText: string; isError: boolean; content: unknown[]; structuredContent?: Record<string, unknown>;
}
