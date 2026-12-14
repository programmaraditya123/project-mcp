export type McpTransport = "streamable_http" | "sse";
export type McpAuthType = "none" | "oauth2_1" | "api_key" | "jwt_bearer" | "jwt_sign" | "basic" | "custom_headers";
export type McpConnectionStatus = "DISCONNECTED" | "CONNECTING" | "AUTHENTICATION" | "INITIALIZING" | "DISCOVERING_TOOLS" | "CONNECTED" | "TOOLS_AVAILABLE" | "AUTHENTICATION_FAILED" | "TOKEN_EXPIRED" | "REAUTHORIZATION_REQUIRED" | "CONNECTION_FAILED" | "SERVER_UNAVAILABLE" | "INITIALIZATION_FAILED" | "TOOL_DISCOVERY_FAILED";

export interface JwtSigningConfig {
  algorithm: "HS256" | "RS256" | "ES256";
  secretOrPrivateKey: string;
  issuer: string;
  subject: string;
  audience: string;
  expiresInSeconds: number;
  keyId?: string;
  additionalClaims?: Record<string, unknown>;
}

export interface McpAuthCredentials {
  headerName?: string;
  headerPrefix?: string;
  apiKey?: string;
  extraHeaders?: Record<string, string>;
  jwtToken?: string;
  jwtSign?: JwtSigningConfig;
  username?: string;
  password?: string;
  customHeaders?: Record<string, string>;
  oauthClientId?: string;
  oauthClientSecret?: string;
  oauthScope?: string;
}

export interface McpServerRecord {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  server_url: string;
  transport_type: McpTransport;
  auth_type: McpAuthType;
  connection_status: McpConnectionStatus;
  server_info: Record<string, unknown> | null;
  protocol_version: string | null;
  last_connected_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface McpToolRecord {
  id: string; connection_id: string; tool_name: string; tool_title: string | null;
  description: string; input_schema: Record<string, unknown>;
  annotations: Record<string, unknown> | null; is_enabled: boolean;
}

export interface PublicMcpServer {
  id: string; name: string; description: string | null; serverUrl: string;
  transportType: McpTransport; authType: McpAuthType; connectionStatus: McpConnectionStatus;
  hasCredentials: boolean; authSummary: string; serverInfo: Record<string, unknown> | null;
  protocolVersion: string | null; toolCount: number;
  lastConnectedAt: string | null; lastError: string | null; createdAt: string;
}

export interface ExternalToolForLlm {
  qualified_name: string; server_id: string; server_name: string;
  tool_name: string; description: string; input_schema: Record<string, unknown>;
}
