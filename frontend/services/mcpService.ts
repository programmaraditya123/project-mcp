import { apiRequest } from "@/services/apiClient";
import type {
  AuthDiscoveryResult, CreateMcpServerPayload, DiscoveredMcpTool, ExecuteMcpToolResponse,
  McpAuthInput, McpAuthType, McpServerDetailsPayload, McpServerItem,
} from "@/types/mcp.types";

export const fetchMcpServers = async (): Promise<McpServerItem[]> =>
  (await apiRequest<{ servers: McpServerItem[] }>("/mcp/servers")).servers;

export const fetchMcpServerDetails = (id: string) =>
  apiRequest<McpServerDetailsPayload>(`/mcp/servers/${id}`);

export const createMcpServer = (payload: CreateMcpServerPayload) =>
  apiRequest<McpServerDetailsPayload>("/mcp/servers", { method: "POST", body: payload });

export const updateMcpServer = async (id: string, payload: Partial<CreateMcpServerPayload>): Promise<McpServerItem> =>
  (await apiRequest<{ server: McpServerItem }>(`/mcp/servers/${id}`, { method: "PATCH", body: payload })).server;

export const deleteMcpServer = (id: string) =>
  apiRequest<void>(`/mcp/servers/${id}`, { method: "DELETE" });

export const connectMcpServer = (id: string) =>
  apiRequest<McpServerDetailsPayload>(`/mcp/servers/${id}/connect`, { method: "POST" });

export const disconnectMcpServer = async (id: string): Promise<McpServerItem> =>
  (await apiRequest<{ server: McpServerItem }>(`/mcp/servers/${id}/disconnect`, { method: "POST" })).server;

export const refreshMcpTools = (id: string) =>
  apiRequest<McpServerDetailsPayload>(`/mcp/servers/${id}/tools/refresh`, { method: "POST" });

export const toggleMcpTool = async (toolId: string, isEnabled: boolean): Promise<DiscoveredMcpTool> =>
  (await apiRequest<{ tool: DiscoveredMcpTool }>(`/mcp/tools/${toolId}`, { method: "PATCH", body: { isEnabled } })).tool;

export const executeMcpToolById = (toolId: string, args: Record<string, unknown>) =>
  apiRequest<ExecuteMcpToolResponse>(`/mcp/tools/${toolId}/execute`, { method: "POST", body: { arguments: args } });

export const discoverMcpAuth = (serverUrl: string) =>
  apiRequest<AuthDiscoveryResult>("/mcp/auth/discover", { method: "POST", body: { serverUrl } });

export const startMcpOAuth = (connectionId: string, scope?: string) =>
  apiRequest<{ alreadyAuthorized: boolean; authorizationUrl: string | null }>("/mcp/auth/oauth/start", { method: "POST", body: { connectionId, scope } });

export const saveMcpCredentials = async (connectionId: string, authType: McpAuthType, credentials: McpAuthInput) =>
  (await apiRequest<{ server: McpServerItem }>("/mcp/auth/credentials", { method: "POST", body: { connectionId, authType, credentials } })).server;

export const deleteMcpAuth = (connectionId: string) =>
  apiRequest<{ server: McpServerItem }>(`/mcp/auth/${connectionId}`, { method: "DELETE" });
