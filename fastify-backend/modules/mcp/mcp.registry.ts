import type { DatabaseClient } from "../../config/db.js";
import type { McpAuthService } from "./mcp.auth.service.js";
import type { McpConnectionService } from "./mcp.client.js";
import type { McpDiscoveryService } from "./mcp.discovery.js";
import type { McpExecutionService } from "./mcp.execution.js";
import { projectEnabledToolsForLlm, toPublicMcpServer } from "./mcp.projector.js";
import { deleteServerByIdAndUser, findServerByIdAndUser, insertServer, listServersByUser, updateServerConfig, updateServerStatus } from "./mcp.repository.js";
import type { createSsrfGuard } from "./mcp.ssrf.js";
import { findToolByIdAndUser, listToolsByConnection, setToolEnabledForUser } from "./mcp.tools.repo.js";
import type { McpAuthCredentials, McpAuthType, McpTransport } from "./mcp.types.js";

const notFound = (msg: string, code: string) => Object.assign(new Error(msg), { statusCode: 404, code, expose: true });

/** High-level MCP Registry coordinating connections, tools, credentials, and LLM projection. */
export function createMcpRegistryService(deps: {
  db: DatabaseClient; ssrfGuard: ReturnType<typeof createSsrfGuard>; authService: McpAuthService;
  connService: McpConnectionService; discoveryService: McpDiscoveryService; executionService: McpExecutionService;
}) {
  const { query } = deps.db;
  const toPublic = (row: Parameters<typeof toPublicMcpServer>[2], authed?: Set<string>) => toPublicMcpServer(query, deps.authService, row, authed);
  const requireServer = async (userId: string, id: string) => {
    const row = await findServerByIdAndUser(query, id, userId);
    if (!row) throw notFound("MCP server not found", "SERVER_NOT_FOUND");
    return row;
  };
  return {
    registerServer: async (userId: string, input: { name: string; description?: string; serverUrl: string; transportType: McpTransport; authType: McpAuthType; credentials?: McpAuthCredentials; autoConnect: boolean }) => {
      const created = await insertServer(query, { userId, name: input.name, description: input.description, serverUrl: (await deps.ssrfGuard.assertSafeUrl(input.serverUrl)).toString(), transportType: input.transportType, authType: input.authType });
      if (input.credentials && Object.keys(input.credentials).length > 0) await deps.authService.saveCredentials(userId, created.id, input.authType, input.credentials);
      if (!input.autoConnect || input.authType === "oauth2_1") return { server: await toPublic(created), tools: [] };
      try { const res = await deps.discoveryService.connectAndDiscover(created); return { server: await toPublic(res.server), tools: res.tools }; }
      catch { return { server: await toPublic((await findServerByIdAndUser(query, created.id, userId)) ?? created), tools: [] }; }
    },
    listServers: async (userId: string) => {
      const [rows, authed] = await Promise.all([listServersByUser(query, userId), deps.authService.listAuthedIds(userId)]);
      return Promise.all(rows.map((r) => toPublic(r, authed)));
    },
    getServerDetails: async (userId: string, id: string) => {
      const [server, tools] = await Promise.all([toPublic(await requireServer(userId, id)), listToolsByConnection(query, id)]);
      return { server, tools };
    },
    updateServer: async (userId: string, id: string, patch: { name?: string; description?: string | null; serverUrl?: string; transportType?: McpTransport; authType?: McpAuthType; credentials?: McpAuthCredentials }) => {
      const cur = await requireServer(userId, id);
      const nextUrl = patch.serverUrl ? (await deps.ssrfGuard.assertSafeUrl(patch.serverUrl)).toString() : cur.server_url;
      const nextAuth = patch.authType ?? cur.auth_type;
      const updated = await updateServerConfig(query, { id, userId, name: patch.name ?? cur.name, description: patch.description !== undefined ? patch.description : cur.description, serverUrl: nextUrl, transportType: patch.transportType ?? cur.transport_type, authType: nextAuth });
      if (patch.credentials) await deps.authService.saveCredentials(userId, id, nextAuth, patch.credentials);
      deps.connService.invalidateConnection(userId, id);
      return toPublic(updated ?? cur);
    },
    deleteServer: async (userId: string, id: string) => {
      deps.connService.invalidateConnection(userId, id); await deps.authService.removeAuth(id, userId);
      if (!(await deleteServerByIdAndUser(query, id, userId))) throw notFound("MCP server not found", "SERVER_NOT_FOUND");
    },
    connectServer: async (userId: string, id: string) => {
      const res = await deps.discoveryService.connectAndDiscover(await requireServer(userId, id));
      return { server: await toPublic(res.server), tools: res.tools };
    },
    disconnectServer: async (userId: string, id: string) => {
      deps.connService.invalidateConnection(userId, id);
      const row = await updateServerStatus(query, { id, userId, status: "DISCONNECTED", lastError: null });
      if (!row) throw notFound("MCP server not found", "SERVER_NOT_FOUND");
      return toPublic(row);
    },
    toggleTool: async (userId: string, toolId: string, isEnabled: boolean) => {
      const updated = await setToolEnabledForUser(query, toolId, userId, isEnabled);
      if (!updated) throw notFound("MCP tool not found", "TOOL_NOT_FOUND");
      return updated;
    },
    executeToolById: async (userId: string, toolId: string, args: Record<string, unknown>, requestId: string) => {
      const tool = await findToolByIdAndUser(query, toolId, userId);
      if (!tool) throw notFound("MCP tool not found", "TOOL_NOT_FOUND");
      return deps.executionService.execute({ userId, serverId: tool.connection_id, toolName: tool.tool_name, args, requestId });
    },
    executeInternalTool: deps.executionService.execute,
    buildExternalToolsForChat: (userId: string) => projectEnabledToolsForLlm(query, userId),
  };
}
export type McpRegistryService = ReturnType<typeof createMcpRegistryService>;
