import type { SqlQueryFn } from "../../config/db.js";
import type { McpToolRecord } from "./mcp.types.js";

const TOOL_COLS = `id, connection_id, tool_name, tool_title, description, input_schema, annotations, is_enabled`;

export interface DiscoveredToolInput {
  toolName: string;
  toolTitle?: string | null;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: Record<string, unknown> | null;
}

/** List all cached MCP tools for a server connection (ownership verified upstream). */
export async function listToolsByConnection(query: SqlQueryFn, connectionId: string): Promise<McpToolRecord[]> {
  return query<McpToolRecord & Record<string, unknown>>(
    `SELECT ${TOOL_COLS} FROM mcp_tools WHERE connection_id = $1 ORDER BY tool_name ASC`,
    [connectionId]
  );
}

/** Find a tool by ID while verifying the parent connection belongs to the user. */
export async function findToolByIdAndUser(query: SqlQueryFn, toolId: string, userId: string) {
  const rows = await query<(McpToolRecord & { server_name: string }) & Record<string, unknown>>(
    `SELECT t.id, t.connection_id, t.tool_name, t.tool_title, t.description, t.input_schema, t.annotations, t.is_enabled, s.name AS server_name
     FROM mcp_tools t INNER JOIN mcp_servers s ON s.id = t.connection_id WHERE t.id = $1 AND s.user_id = $2`,
    [toolId, userId]
  );
  return rows[0] ?? null;
}

/** Replace discovered tools for a connection while preserving existing is_enabled toggles. */
export async function syncConnectionTools(query: SqlQueryFn, connectionId: string, tools: DiscoveredToolInput[]): Promise<McpToolRecord[]> {
  const existing = await listToolsByConnection(query, connectionId);
  const enabledMap = new Map(existing.map((t) => [t.tool_name, t.is_enabled]));
  const incomingNames = tools.map((t) => t.toolName);
  if (incomingNames.length === 0) {
    await query(`DELETE FROM mcp_tools WHERE connection_id = $1`, [connectionId]);
    return [];
  }
  await query(`DELETE FROM mcp_tools WHERE connection_id = $1 AND NOT (tool_name = ANY($2::text[]))`, [connectionId, incomingNames]);
  for (const tool of tools) {
    await query(
      `INSERT INTO mcp_tools (connection_id, tool_name, tool_title, description, input_schema, annotations, is_enabled)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7)
       ON CONFLICT (connection_id, tool_name) DO UPDATE SET
         tool_title = EXCLUDED.tool_title, description = EXCLUDED.description,
         input_schema = EXCLUDED.input_schema, annotations = EXCLUDED.annotations, updated_at = now()`,
      [connectionId, tool.toolName, tool.toolTitle ?? null, tool.description, JSON.stringify(tool.inputSchema), tool.annotations ? JSON.stringify(tool.annotations) : null, enabledMap.get(tool.toolName) ?? true]
    );
  }
  return listToolsByConnection(query, connectionId);
}

/** Toggle an individual tool's enabled status for the owning user. */
export async function setToolEnabledForUser(query: SqlQueryFn, toolId: string, userId: string, isEnabled: boolean): Promise<McpToolRecord | null> {
  const rows = await query<McpToolRecord & Record<string, unknown>>(
    `UPDATE mcp_tools t SET is_enabled = $3, updated_at = now() FROM mcp_servers s
     WHERE t.id = $1 AND t.connection_id = s.id AND s.user_id = $2
     RETURNING t.id, t.connection_id, t.tool_name, t.tool_title, t.description, t.input_schema, t.annotations, t.is_enabled`,
    [toolId, userId, isEnabled]
  );
  return rows[0] ?? null;
}

/** List all enabled tools across non-failed servers owned by a user for AI chat injection. */
export async function listEnabledToolsForUser(query: SqlQueryFn, userId: string): Promise<Array<McpToolRecord & { server_name: string }>> {
  return query<(McpToolRecord & { server_name: string }) & Record<string, unknown>>(
    `SELECT t.id, t.connection_id, t.tool_name, t.tool_title, t.description, t.input_schema, t.annotations, t.is_enabled, s.name AS server_name
     FROM mcp_tools t INNER JOIN mcp_servers s ON s.id = t.connection_id
     WHERE s.user_id = $1 AND t.is_enabled = true AND s.connection_status IN ('CONNECTED', 'TOOLS_AVAILABLE', 'DISCONNECTED', 'TOKEN_EXPIRED')
     ORDER BY s.name ASC, t.tool_name ASC`,
    [userId]
  );
}
