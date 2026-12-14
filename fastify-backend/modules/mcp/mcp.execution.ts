import type { DatabaseClient } from "../../config/db.js";
import type { LogService } from "../logs/log.service.js";
import type { McpAuthService } from "./mcp.auth.service.js";
import { mapMcpError, type McpConnectionService } from "./mcp.client.js";
import { findServerByIdAndUser, updateServerStatus } from "./mcp.repository.js";
import { validateToolInputWithAjv } from "./mcp.schema.js";
import { listToolsByConnection } from "./mcp.tools.repo.js";

const EXECUTION_TIMEOUT_MS = 30_000;

function formatMcpToolResult(result: Record<string, unknown>) {
  const blocks = Array.isArray(result.content) ? result.content as Array<Record<string, unknown>> : [];
  const textParts = blocks.map((b) => {
    if (b.type === "text" && typeof b.text === "string") return b.text;
    if (b.type === "resource" && b.resource && typeof b.resource === "object") {
      const res = b.resource as Record<string, unknown>;
      return typeof res.text === "string" ? res.text : `[Resource: ${String(res.uri ?? "unknown")}]`;
    }
    if (b.type === "image") return `[Image output (${String(b.mimeType ?? "image/*")})]`;
    if (b.type === "resource_link") return `[Resource Link: ${String(b.uri ?? b.name ?? "")}]`;
    return JSON.stringify(b);
  });
  const structuredContent = result.structuredContent && typeof result.structuredContent === "object" ? result.structuredContent as Record<string, unknown> : undefined;
  return { resultText: textParts.join("\n") || (structuredContent ? JSON.stringify(structuredContent) : JSON.stringify(result)), content: blocks, structuredContent, isError: Boolean(result.isError) };
}

/** Validate schemas, enforce ownership/toggles, refresh OAuth on 401 retry, and run tools. */
export function createMcpExecutionService(db: DatabaseClient, connService: McpConnectionService, authService: McpAuthService, logService: LogService, timeoutMs = EXECUTION_TIMEOUT_MS) {
  const execute = async (input: { userId: string; serverId: string; toolName: string; args: Record<string, unknown>; requestId: string }) => {
    const startMs = Date.now();
    const server = await findServerByIdAndUser(db.query, input.serverId, input.userId);
    if (!server) throw Object.assign(new Error("MCP server not found"), { statusCode: 404, code: "SERVER_NOT_FOUND", expose: true });
    const tool = (await listToolsByConnection(db.query, server.id)).find((t) => t.tool_name === input.toolName);
    if (!tool) throw Object.assign(new Error(`Tool '${input.toolName}' not found on server '${server.name}'`), { statusCode: 404, code: "TOOL_NOT_FOUND", expose: true });
    if (!tool.is_enabled) throw Object.assign(new Error(`Tool '${input.toolName}' is disabled`), { statusCode: 403, code: "TOOL_DISABLED", expose: true });
    validateToolInputWithAjv(tool.input_schema, input.args);

    const runCall = () => connService.withClient(server, (c) => c.callTool({ name: input.toolName, arguments: input.args }, undefined, { timeout: timeoutMs, resetTimeoutOnProgress: true }));
    try {
      let raw: Awaited<ReturnType<typeof runCall>>;
      try {
        raw = await runCall();
      } catch (firstErr) {
        const mapped = mapMcpError(firstErr);
        if (mapped.code === "AUTHENTICATION_FAILED" && server.auth_type === "oauth2_1") {
          connService.invalidateConnection(input.userId, server.id);
          if (!(await authService.refreshOAuth(server))) throw Object.assign(new Error("OAuth authorization expired; reconnect required"), { statusCode: 401, code: "REAUTHORIZATION_REQUIRED", expose: true });
          raw = await runCall();
        } else { connService.invalidateConnection(input.userId, server.id); throw mapped; }
      }
      const formatted = formatMcpToolResult(raw as unknown as Record<string, unknown>);
      await logService.emitMcpEvent({ action: "tool_execute", status: formatted.isError ? "error" : "ok", requestId: input.requestId, userId: input.userId, latencyMs: Date.now() - startMs, metadata: { serverId: server.id, serverName: server.name, toolName: input.toolName, isError: formatted.isError } });
      return { server: server.name, tool: input.toolName, ...formatted };
    } catch (err) {
      const mapped = mapMcpError(err);
      if (["REAUTHORIZATION_REQUIRED", "AUTHENTICATION_FAILED", "TOKEN_EXPIRED"].includes(mapped.code)) {
        await updateServerStatus(db.query, { id: server.id, userId: input.userId, status: mapped.code as "AUTHENTICATION_FAILED" | "TOKEN_EXPIRED" | "REAUTHORIZATION_REQUIRED", lastError: mapped.message });
      }
      await logService.emitMcpEvent({ action: "tool_execute", status: "error", requestId: input.requestId, userId: input.userId, latencyMs: Date.now() - startMs, metadata: { serverId: server.id, serverName: server.name, toolName: input.toolName, errorCode: mapped.code } });
      throw mapped;
    }
  };
  return { execute };
}
export type McpExecutionService = ReturnType<typeof createMcpExecutionService>;
