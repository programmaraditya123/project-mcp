import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createSsrfSafeFetch } from "./mcp.auth.discovery.js";
import type { McpAuthService } from "./mcp.auth.service.js";
import type { ResolvedTransportAuth } from "./mcp.auth.types.js";
import type { McpConnectionPool } from "./mcp.pool.js";
import type { createSsrfGuard } from "./mcp.ssrf.js";
import type { McpServerRecord } from "./mcp.types.js";

/** Normalize low-level MCP SDK/transport errors into structured public error codes. */
export function mapMcpError(err: unknown): Error & { statusCode: number; code: string; expose: boolean } {
  const e = err as { statusCode?: number; code?: unknown; message?: string; name?: string };
  const msg = e?.message || "MCP operation failed";
  const lower = msg.toLowerCase();
  if (typeof e?.code === "string" && e.statusCode) return Object.assign(new Error(msg), { statusCode: e.statusCode, code: e.code, expose: true });
  if (e?.name === "UnauthorizedError" || e?.code === 401 || lower.includes("unauthorized") || lower.includes("401") || lower.includes("403")) return Object.assign(new Error(msg), { statusCode: 401, code: "AUTHENTICATION_FAILED", expose: true });
  if (e?.code === -32001 || lower.includes("timeout") || lower.includes("timed out") || lower.includes("abort")) return Object.assign(new Error("MCP server request timed out"), { statusCode: 504, code: "TOOL_EXECUTION_TIMEOUT", expose: true });
  if (lower.includes("fetch failed") || lower.includes("econnrefused") || lower.includes("enotfound")) return Object.assign(new Error(`MCP server unreachable: ${msg}`), { statusCode: 502, code: "SERVER_UNAVAILABLE", expose: true });
  return Object.assign(new Error(msg), { statusCode: 502, code: "CONNECTION_FAILED", expose: true });
}

function createTransport(server: McpServerRecord, url: URL, auth: ResolvedTransportAuth, safeFetch: ReturnType<typeof createSsrfSafeFetch>) {
  const hasHeaders = Object.keys(auth.headers).length > 0;
  const requestInit = hasHeaders ? { headers: auth.headers } : undefined;
  if (server.transport_type === "sse") {
    return new SSEClientTransport(url, {
      fetch: safeFetch,
      ...(auth.authProvider ? { authProvider: auth.authProvider } : {}),
      ...(requestInit ? { requestInit, eventSourceInit: { fetch: (u, init) => safeFetch(u, { ...init, headers: { ...auth.headers, ...(init?.headers as Record<string, string>) } }) } } : {}),
    });
  }
  return new StreamableHTTPClientTransport(url, { fetch: safeFetch, ...(auth.authProvider ? { authProvider: auth.authProvider } : {}), ...(requestInit ? { requestInit } : {}) });
}

/** Establish SSRF-safe, pluggable-auth MCP sessions over Streamable HTTP or legacy SSE. */
export function createMcpConnectionService(authService: McpAuthService, ssrfGuard: ReturnType<typeof createSsrfGuard>, pool: McpConnectionPool) {
  const safeFetch = createSsrfSafeFetch(ssrfGuard, 15_000);

  const connectFresh = async (server: McpServerRecord, onListChanged?: () => void): Promise<Client> => {
    const targetUrl = await ssrfGuard.assertSafeUrl(server.server_url);
    const auth = await authService.resolveTransportAuth(server);
    const transport = createTransport(server, targetUrl, auth, safeFetch);
    const client = new Client({ name: "project-mcp-gateway", version: "2.0.0" }, { capabilities: {}, ...(onListChanged ? { listChanged: { tools: { onChanged: () => onListChanged() } } } : {}) });
    try {
      await client.connect(transport, { timeout: 15_000 });
      return client;
    } catch (err) {
      void client.close().catch(() => undefined);
      throw mapMcpError(err);
    }
  };

  const withClient = async <T>(server: McpServerRecord, fn: (client: Client) => Promise<T>, opts?: { fresh?: boolean; onListChanged?: () => void }): Promise<T> => {
    if (opts?.fresh) {
      pool.invalidate(server.user_id, server.id);
      const client = await connectFresh(server, opts.onListChanged);
      try { return await fn(client); } finally { void client.close().catch(() => undefined); }
    }
    const seed = `${server.server_url}|${server.transport_type}|${server.auth_type}|${server.updated_at}`;
    return fn(await pool.acquire(server.user_id, server.id, seed, () => connectFresh(server, opts?.onListChanged)));
  };

  return { connectFresh, withClient, invalidateConnection: (userId: string, id: string) => pool.invalidate(userId, id) };
}
export type McpConnectionService = ReturnType<typeof createMcpConnectionService>;
