export type McpTransport = "streamable_http" | "sse";
export type McpAuthType = "none" | "bearer" | "api_key" | "custom_headers";

export interface McpAuthInput {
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

export interface McpServerItem {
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

export interface CreateMcpServerPayload {
  name: string;
  serverUrl: string;
  transport: McpTransport;
  authType: McpAuthType;
  auth?: McpAuthInput;
  enabled?: boolean;
}

export interface UpdateMcpServerPayload {
  name?: string;
  serverUrl?: string;
  transport?: McpTransport;
  authType?: McpAuthType;
  auth?: McpAuthInput;
  enabled?: boolean;
}

export interface ExecuteMcpToolResponse {
  serverName: string;
  toolName: string;
  latencyMs: number;
  howItWorks: string;
  result: unknown;
}
