export type McpTransport = "streamable_http" | "sse";
export type McpAuthType = "none" | "bearer" | "api_key" | "custom_headers";

export interface McpAuthConfig {
  bearerToken?: string;
  apiKeyHeader?: string;
  apiKeyValue?: string;
  customHeaders?: Record<string, string>;
}

export interface DiscoveredMcpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpServerRecord {
  id: string;
  user_id: string;
  name: string;
  server_url: string;
  transport: McpTransport;
  auth_type: McpAuthType;
  encrypted_auth: string | null;
  enabled: boolean;
  discovered_tools: DiscoveredMcpTool[];
  last_tested_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicMcpServer {
  id: string;
  name: string;
  serverUrl: string;
  transport: McpTransport;
  authType: McpAuthType;
  hasAuth: boolean;
  authSummary: string;
  enabled: boolean;
  discoveredTools: DiscoveredMcpTool[];
  lastTestedAt: string | null;
  lastError: string | null;
  createdAt: string;
}

export interface ExternalToolForLlm {
  qualified_name: string;
  server_id: string;
  server_name: string;
  tool_name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

/** Build safe public representation omitting encrypted credentials. */
export function toPublicMcpServer(row: McpServerRecord, authSummary: string): PublicMcpServer {
  return {
    id: row.id, name: row.name, serverUrl: row.server_url, transport: row.transport,
    authType: row.auth_type, hasAuth: Boolean(row.encrypted_auth), authSummary,
    enabled: row.enabled, discoveredTools: row.discovered_tools ?? [],
    lastTestedAt: row.last_tested_at, lastError: row.last_error, createdAt: row.created_at,
  };
}
