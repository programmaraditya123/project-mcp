import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import type { DatabaseClient } from "../../config/db.js";
import type { McpConnectionService } from "./mcp.client.js";
import { updateServerStatus } from "./mcp.repository.js";
import { syncConnectionTools, type DiscoveredToolInput } from "./mcp.tools.repo.js";
import type { McpConnectionStatus, McpServerRecord, McpToolRecord } from "./mcp.types.js";

const MAX_TOOL_PAGES = 20;

async function fetchAllToolsPaginated(client: Client): Promise<DiscoveredToolInput[]> {
  const collected: DiscoveredToolInput[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_TOOL_PAGES; page++) {
    const res = await client.listTools(cursor ? { cursor } : undefined);
    for (const tool of res.tools) {
      collected.push({
        toolName: tool.name,
        toolTitle: typeof (tool as { title?: unknown }).title === "string" ? (tool as { title?: string }).title : null,
        description: tool.description ?? "",
        inputSchema: (tool.inputSchema ?? { type: "object", properties: {} }) as Record<string, unknown>,
        annotations: (tool.annotations as Record<string, unknown> | undefined) ?? null,
      });
    }
    if (!res.nextCursor) break;
    cursor = res.nextCursor;
  }
  return collected;
}

function mapFailureStatus(code: string): McpConnectionStatus {
  if (code === "REAUTHORIZATION_REQUIRED") return "REAUTHORIZATION_REQUIRED";
  if (code === "TOKEN_EXPIRED") return "TOKEN_EXPIRED";
  if (code === "AUTHENTICATION_FAILED") return "AUTHENTICATION_FAILED";
  if (code === "SERVER_UNAVAILABLE") return "SERVER_UNAVAILABLE";
  return "CONNECTION_FAILED";
}

/** Perform MCP initialization handshake, paginated tools/list discovery, and transactional DB sync. */
export function createMcpDiscoveryService(db: DatabaseClient, connService: McpConnectionService) {
  const connectAndDiscover = async (server: McpServerRecord): Promise<{ server: McpServerRecord; tools: McpToolRecord[] }> => {
    await updateServerStatus(db.query, { id: server.id, userId: server.user_id, status: "CONNECTING", lastError: null });
    try {
      let tools: DiscoveredToolInput[] = [];
      let serverInfo: Record<string, unknown> | null = null;
      let protocolVersion: string | null = null;

      await connService.withClient(server, async (client) => {
        const ver = client.getServerVersion();
        serverInfo = ver ? (ver as unknown as Record<string, unknown>) : null;
        protocolVersion = typeof ver?.version === "string" ? ver.version : null;
        await updateServerStatus(db.query, { id: server.id, userId: server.user_id, status: "DISCOVERING_TOOLS", lastError: null, serverInfo, protocolVersion });
        try {
          tools = await fetchAllToolsPaginated(client);
        } catch (err) {
          throw Object.assign(new Error(err instanceof Error ? err.message : "Failed to list MCP tools"), { statusCode: 502, code: "TOOL_DISCOVERY_FAILED", expose: true });
        }
      }, { fresh: true });

      const status: McpConnectionStatus = tools.length > 0 ? "TOOLS_AVAILABLE" : "CONNECTED";
      return await db.withTransaction(async (tx) => {
        const updated = await updateServerStatus(tx, { id: server.id, userId: server.user_id, status, lastError: null, serverInfo, protocolVersion, markConnected: true });
        const syncedTools = await syncConnectionTools(tx, server.id, tools);
        return { server: updated ?? { ...server, connection_status: status }, tools: syncedTools };
      });
    } catch (err) {
      const e = err as { code?: string; message?: string };
      const code = e.code || "CONNECTION_FAILED";
      const failStatus: McpConnectionStatus = code === "TOOL_DISCOVERY_FAILED" ? "TOOL_DISCOVERY_FAILED" : mapFailureStatus(code);
      await updateServerStatus(db.query, { id: server.id, userId: server.user_id, status: failStatus, lastError: e.message || "Connection failed" });
      throw err;
    }
  };

  return { connectAndDiscover };
}

export type McpDiscoveryService = ReturnType<typeof createMcpDiscoveryService>;
