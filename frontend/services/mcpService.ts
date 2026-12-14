import { apiRequest } from "@/services/apiClient";
import type {
  CreateMcpServerPayload,
  ExecuteMcpToolResponse,
  McpServerItem,
  UpdateMcpServerPayload,
} from "@/types/mcp.types";

/** List all MCP servers registered by the signed-in user. */
export async function fetchMcpServers(): Promise<McpServerItem[]> {
  const data = await apiRequest<{ servers: McpServerItem[] }>("/mcp/servers", { method: "GET" });
  return data.servers;
}

/** Register and authenticate a new remote MCP server and discover its tools. */
export async function createMcpServer(payload: CreateMcpServerPayload): Promise<McpServerItem> {
  const data = await apiRequest<{ server: McpServerItem }>("/mcp/servers", {
    method: "POST",
    body: payload,
  });
  return data.server;
}

/** Update MCP server settings, enabled flag, or encrypted credentials. */
export async function updateMcpServer(
  id: string,
  payload: UpdateMcpServerPayload
): Promise<McpServerItem> {
  const data = await apiRequest<{ server: McpServerItem }>(`/mcp/servers/${id}`, {
    method: "PATCH",
    body: payload,
  });
  return data.server;
}

/** Re-connect to an MCP server and refresh its discovered tools. */
export async function discoverMcpServer(id: string): Promise<McpServerItem> {
  const data = await apiRequest<{ server: McpServerItem }>(`/mcp/servers/${id}/discover`, {
    method: "POST",
  });
  return data.server;
}

/** Execute a specific tool on an authenticated MCP server directly. */
export async function executeMcpTool(
  id: string,
  toolName: string,
  args: Record<string, unknown>
): Promise<ExecuteMcpToolResponse> {
  return apiRequest<ExecuteMcpToolResponse>(`/mcp/servers/${id}/execute`, {
    method: "POST",
    body: { toolName, arguments: args },
  });
}

/** Remove an MCP server configuration. */
export async function deleteMcpServer(id: string): Promise<void> {
  await apiRequest<void>(`/mcp/servers/${id}`, { method: "DELETE" });
}
