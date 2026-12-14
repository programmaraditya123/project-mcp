import type { SqlQueryFn } from "../../config/db.js";
import type { McpAuthType, McpConnectionStatus, McpServerRecord, McpTransport } from "./mcp.types.js";

const COLS = `id, user_id, name, description, server_url, transport_type, auth_type,
  connection_status, server_info, protocol_version, last_connected_at, last_error, created_at, updated_at`;

/** List all MCP server connections owned by a user. */
export async function listServersByUser(query: SqlQueryFn, userId: string): Promise<McpServerRecord[]> {
  return query<McpServerRecord & Record<string, unknown>>(`SELECT ${COLS} FROM mcp_servers WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
}

/** Fetch one MCP server connection verifying user ownership. */
export async function findServerByIdAndUser(query: SqlQueryFn, id: string, userId: string): Promise<McpServerRecord | null> {
  const rows = await query<McpServerRecord & Record<string, unknown>>(`SELECT ${COLS} FROM mcp_servers WHERE id = $1 AND user_id = $2`, [id, userId]);
  return rows[0] ?? null;
}

/** Insert a new user-owned MCP server connection record. */
export async function insertServer(
  query: SqlQueryFn,
  input: { userId: string; name: string; description?: string | null; serverUrl: string; transportType: McpTransport; authType: McpAuthType }
): Promise<McpServerRecord> {
  const rows = await query<McpServerRecord & Record<string, unknown>>(
    `INSERT INTO mcp_servers (user_id, name, description, server_url, transport_type, auth_type, connection_status)
     VALUES ($1, $2, $3, $4, $5, $6, 'DISCONNECTED') RETURNING ${COLS}`,
    [input.userId, input.name, input.description ?? null, input.serverUrl, input.transportType, input.authType]
  );
  return rows[0];
}

/** Update MCP server configuration fields scoped by user ownership. */
export async function updateServerConfig(
  query: SqlQueryFn,
  input: { id: string; userId: string; name: string; description: string | null; serverUrl: string; transportType: McpTransport; authType: McpAuthType }
): Promise<McpServerRecord | null> {
  const rows = await query<McpServerRecord & Record<string, unknown>>(
    `UPDATE mcp_servers SET name=$3, description=$4, server_url=$5, transport_type=$6, auth_type=$7, updated_at=now()
     WHERE id=$1 AND user_id=$2 RETURNING ${COLS}`,
    [input.id, input.userId, input.name, input.description, input.serverUrl, input.transportType, input.authType]
  );
  return rows[0] ?? null;
}

/** Update connection lifecycle status, negotiated server info, and error details. */
export async function updateServerStatus(
  query: SqlQueryFn,
  input: { id: string; userId: string; status: McpConnectionStatus; lastError: string | null; serverInfo?: Record<string, unknown> | null; protocolVersion?: string | null; markConnected?: boolean }
): Promise<McpServerRecord | null> {
  const rows = await query<McpServerRecord & Record<string, unknown>>(
    `UPDATE mcp_servers SET
       connection_status = $3, last_error = $4,
       server_info = COALESCE($5::jsonb, server_info),
       protocol_version = COALESCE($6, protocol_version),
       last_connected_at = CASE WHEN $7 THEN now() ELSE last_connected_at END,
       updated_at = now()
     WHERE id = $1 AND user_id = $2 RETURNING ${COLS}`,
    [input.id, input.userId, input.status, input.lastError, input.serverInfo ? JSON.stringify(input.serverInfo) : null, input.protocolVersion ?? null, Boolean(input.markConnected)]
  );
  return rows[0] ?? null;
}

/** Delete an MCP server connection (cascading credentials, tokens, tools, and OAuth sessions). */
export async function deleteServerByIdAndUser(query: SqlQueryFn, id: string, userId: string): Promise<boolean> {
  const rows = await query<{ id: string }>(`DELETE FROM mcp_servers WHERE id=$1 AND user_id=$2 RETURNING id`, [id, userId]);
  return rows.length > 0;
}
