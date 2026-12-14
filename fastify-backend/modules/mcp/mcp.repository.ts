import type { DatabaseClient } from "../../config/db.js";
import type { DiscoveredMcpTool, McpAuthType, McpServerRecord, McpTransport } from "./mcp.types.js";

const COLS = `id, user_id, name, server_url, transport, auth_type, encrypted_auth, enabled,
  discovered_tools, last_tested_at, last_error, created_at, updated_at`;

/** List all MCP servers owned by a specific user. */
export async function listServersByUser(db: DatabaseClient, userId: string): Promise<McpServerRecord[]> {
  return db.query<McpServerRecord & Record<string, unknown>>(
    `SELECT ${COLS} FROM mcp_servers WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
}

/** List enabled MCP servers owned by a user for AI chat tool injection. */
export async function listEnabledServersByUser(db: DatabaseClient, userId: string): Promise<McpServerRecord[]> {
  return db.query<McpServerRecord & Record<string, unknown>>(
    `SELECT ${COLS} FROM mcp_servers WHERE user_id = $1 AND enabled = true ORDER BY created_at DESC`,
    [userId]
  );
}

/** Fetch one MCP server verifying user ownership. */
export async function findServerByIdAndUser(db: DatabaseClient, serverId: string, userId: string): Promise<McpServerRecord | null> {
  const rows = await db.query<McpServerRecord & Record<string, unknown>>(
    `SELECT ${COLS} FROM mcp_servers WHERE id = $1 AND user_id = $2`,
    [serverId, userId]
  );
  return rows[0] ?? null;
}

/** Insert a new authenticated MCP server record for a user. */
export async function insertMcpServer(
  db: DatabaseClient,
  input: { userId: string; name: string; serverUrl: string; transport: McpTransport; authType: McpAuthType; encryptedAuth: string | null; enabled: boolean }
): Promise<McpServerRecord> {
  const rows = await db.query<McpServerRecord & Record<string, unknown>>(
    `INSERT INTO mcp_servers (user_id, name, server_url, transport, auth_type, encrypted_auth, enabled)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${COLS}`,
    [input.userId, input.name, input.serverUrl, input.transport, input.authType, input.encryptedAuth, input.enabled]
  );
  return rows[0];
}

/** Update MCP server metadata or encrypted credentials scoped by user ownership. */
export async function updateMcpServerRecord(
  db: DatabaseClient,
  input: { id: string; userId: string; name: string; serverUrl: string; transport: McpTransport; authType: McpAuthType; encryptedAuth: string | null; enabled: boolean }
): Promise<McpServerRecord | null> {
  const rows = await db.query<McpServerRecord & Record<string, unknown>>(
    `UPDATE mcp_servers SET name=$3, server_url=$4, transport=$5, auth_type=$6, encrypted_auth=$7, enabled=$8, updated_at=now()
     WHERE id=$1 AND user_id=$2 RETURNING ${COLS}`,
    [input.id, input.userId, input.name, input.serverUrl, input.transport, input.authType, input.encryptedAuth, input.enabled]
  );
  return rows[0] ?? null;
}

/** Persist discovered MCP tools and last test status/error. */
export async function saveDiscoveredTools(db: DatabaseClient, serverId: string, userId: string, tools: DiscoveredMcpTool[], lastError: string | null): Promise<McpServerRecord | null> {
  const rows = await db.query<McpServerRecord & Record<string, unknown>>(
    `UPDATE mcp_servers SET discovered_tools=$3::jsonb, last_tested_at=now(), last_error=$4, updated_at=now() WHERE id=$1 AND user_id=$2 RETURNING ${COLS}`,
    [serverId, userId, JSON.stringify(tools), lastError]
  );
  return rows[0] ?? null;
}

/** Delete an MCP server owned by a user. */
export async function deleteMcpServerRecord(db: DatabaseClient, serverId: string, userId: string): Promise<boolean> {
  const rows = await db.query<{ id: string }>(`DELETE FROM mcp_servers WHERE id = $1 AND user_id = $2 RETURNING id`, [serverId, userId]);
  return rows.length > 0;
}
