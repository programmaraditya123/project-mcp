import type { DatabaseClient } from "../../config/db.js";
import type { AppEnv } from "../../config/env.js";
import { discoverRemoteMcpTools, executeRemoteMcpTool } from "./mcp.client.js";
import { buildAuthHeaders, decryptMcpAuth, encryptMcpAuth, summarizeMcpAuth } from "./mcp.crypto.js";
import { deleteMcpServerRecord, findServerByIdAndUser, insertMcpServer, listEnabledServersByUser, listServersByUser, saveDiscoveredTools, updateMcpServerRecord } from "./mcp.repository.js";
import { validateToolArgsAgainstSchema } from "./mcp.schema.js";
import { toPublicMcpServer, type ExternalToolForLlm, type McpAuthConfig, type McpAuthType, type McpServerRecord, type McpTransport, type PublicMcpServer } from "./mcp.types.js";

/** Manage per-user MCP server configs, encrypted credentials, discovery, and execution. */
export function createMcpService(db: DatabaseClient, env: Pick<AppEnv, "JWT_ACCESS_SECRET" | "MCP_ENCRYPTION_SECRET">) {
  const encKey = env.MCP_ENCRYPTION_SECRET || env.JWT_ACCESS_SECRET;
  const present = (row: McpServerRecord): PublicMcpServer => toPublicMcpServer(row, summarizeMcpAuth(row.auth_type, Boolean(row.encrypted_auth)));

  const listUserServers = async (userId: string) => (await listServersByUser(db, userId)).map(present);

  const discoverTools = async (userId: string, serverId: string): Promise<PublicMcpServer> => {
    const row = await findServerByIdAndUser(db, serverId, userId);
    if (!row) throw Object.assign(new Error("MCP server not found"), { statusCode: 404, code: "NOT_FOUND" });
    const headers = buildAuthHeaders(row.auth_type, decryptMcpAuth(row.encrypted_auth, encKey));
    try {
      const tools = await discoverRemoteMcpTools(row.server_url, row.transport, headers);
      const saved = await saveDiscoveredTools(db, serverId, userId, tools, null);
      return present(saved ?? row);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to connect to MCP server";
      const saved = await saveDiscoveredTools(db, serverId, userId, row.discovered_tools ?? [], msg);
      return present(saved ?? row);
    }
  };

  const registerServer = async (userId: string, input: { name: string; serverUrl: string; transport: McpTransport; authType: McpAuthType; auth?: McpAuthConfig; enabled: boolean }) => {
    const encryptedAuth = input.authType === "none" ? null : encryptMcpAuth(input.auth, encKey);
    const created = await insertMcpServer(db, { userId, name: input.name, serverUrl: input.serverUrl, transport: input.transport, authType: input.authType, encryptedAuth, enabled: input.enabled });
    return discoverTools(userId, created.id);
  };

  const updateServer = async (userId: string, serverId: string, input: { name?: string; serverUrl?: string; transport?: McpTransport; authType?: McpAuthType; auth?: McpAuthConfig; enabled?: boolean }) => {
    const existing = await findServerByIdAndUser(db, serverId, userId);
    if (!existing) throw Object.assign(new Error("MCP server not found"), { statusCode: 404, code: "NOT_FOUND" });
    const nextAuthType = input.authType ?? existing.auth_type;
    const nextEnc = nextAuthType === "none" ? null : input.auth ? encryptMcpAuth(input.auth, encKey) : existing.encrypted_auth;
    const updated = await updateMcpServerRecord(db, { id: serverId, userId, name: input.name ?? existing.name, serverUrl: input.serverUrl ?? existing.server_url, transport: input.transport ?? existing.transport, authType: nextAuthType, encryptedAuth: nextEnc, enabled: input.enabled ?? existing.enabled });
    if (!updated) throw Object.assign(new Error("MCP server not found"), { statusCode: 404, code: "NOT_FOUND" });
    if (input.serverUrl || input.auth || input.transport || input.authType) return discoverTools(userId, serverId);
    return present(updated);
  };

  const deleteServer = async (userId: string, serverId: string) => {
    const ok = await deleteMcpServerRecord(db, serverId, userId);
    if (!ok) throw Object.assign(new Error("MCP server not found"), { statusCode: 404, code: "NOT_FOUND" });
  };

  const executeTool = async (userId: string, serverId: string, toolName: string, args: Record<string, unknown>) => {
    const row = await findServerByIdAndUser(db, serverId, userId);
    if (!row || !row.enabled) throw Object.assign(new Error("Enabled MCP server not found"), { statusCode: 404, code: "NOT_FOUND" });
    const toolMeta = (row.discovered_tools ?? []).find((t) => t.name === toolName);
    if (toolMeta) validateToolArgsAgainstSchema(toolMeta.inputSchema, args);
    const headers = buildAuthHeaders(row.auth_type, decryptMcpAuth(row.encrypted_auth, encKey));
    const started = Date.now();
    const result = await executeRemoteMcpTool(row.server_url, row.transport, headers, toolName, args);
    return { serverName: row.name, toolName, latencyMs: Date.now() - started, howItWorks: `Authenticated call to MCP server "${row.name}" (${row.transport}) invoking "${toolName}".`, result };
  };

  const buildExternalToolsForChat = async (userId: string): Promise<ExternalToolForLlm[]> => {
    const servers = await listEnabledServersByUser(db, userId);
    const out: ExternalToolForLlm[] = [];
    for (const s of servers) {
      const prefix = s.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8);
      for (const t of s.discovered_tools ?? []) {
        const cleanTool = t.name.replace(/[^a-zA-Z0-9_-]/g, "_");
        out.push({ qualified_name: `mcp_${prefix}_${cleanTool}`.slice(0, 64), server_id: s.id, server_name: s.name, tool_name: t.name, description: `[${s.name}] ${t.description || t.name}`, input_schema: t.inputSchema });
      }
    }
    return out;
  };

  return { listUserServers, registerServer, updateServer, discoverTools, deleteServer, executeTool, buildExternalToolsForChat };
}
