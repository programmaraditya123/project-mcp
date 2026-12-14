import type { SqlQueryFn } from "../../config/db.js";
import type { McpAuthService } from "./mcp.auth.service.js";
import { listEnabledToolsForUser, listToolsByConnection } from "./mcp.tools.repo.js";
import type { ExternalToolForLlm, McpServerRecord, PublicMcpServer } from "./mcp.types.js";

const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 16) || "mcp";

/** Format a server record into a zero-secret PublicMcpServer DTO for frontend responses. */
export async function toPublicMcpServer(
  query: SqlQueryFn,
  authService: McpAuthService,
  row: McpServerRecord,
  authedIds?: Set<string>
): Promise<PublicMcpServer> {
  const [{ hasCredentials, authSummary }, tools] = await Promise.all([
    authService.summarizeServer(row, authedIds),
    listToolsByConnection(query, row.id),
  ]);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    serverUrl: row.server_url,
    transportType: row.transport_type,
    authType: row.auth_type,
    connectionStatus: row.connection_status,
    hasCredentials,
    authSummary,
    serverInfo: row.server_info,
    protocolVersion: row.protocol_version,
    toolCount: tools.filter((t) => t.is_enabled).length,
    lastConnectedAt: row.last_connected_at,
    lastError: row.last_error,
    createdAt: row.created_at,
  };
}

/** Build collision-proof, LLM-safe (<serverSlug>_<id4>__<tool>) external tool definitions. */
export async function projectEnabledToolsForLlm(query: SqlQueryFn, userId: string): Promise<ExternalToolForLlm[]> {
  const rows = await listEnabledToolsForUser(query, userId);
  const seen = new Set<string>();
  return rows.map((t) => {
    const base = `${toSlug(t.server_name)}_${t.connection_id.slice(0, 4)}__${t.tool_name.replace(/[^a-zA-Z0-9_-]/g, "_")}`.slice(0, 64);
    let qName = base;
    for (let i = 2; seen.has(qName); i++) {
      qName = `${base.slice(0, 60)}_${i}`;
    }
    seen.add(qName);
    return {
      qualified_name: qName,
      server_id: t.connection_id,
      server_name: t.server_name,
      tool_name: t.tool_name,
      description: t.description,
      input_schema: t.input_schema,
    };
  });
}
