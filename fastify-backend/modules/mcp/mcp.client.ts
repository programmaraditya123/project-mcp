import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { DiscoveredMcpTool, McpTransport } from "./mcp.types.js";

const MCP_TIMEOUT_MS = 15_000;

/** Connect an @modelcontextprotocol/sdk Client with custom auth headers and timeout. */
async function withMcpClient<T>(
  serverUrl: string,
  transportType: McpTransport,
  headers: Record<string, string>,
  fn: (client: Client) => Promise<T>
): Promise<T> {
  const url = new URL(serverUrl);
  const client = new Client({ name: "project-mcp-gateway", version: "1.0.0" }, { capabilities: {} });
  const transport =
    transportType === "sse"
      ? new SSEClientTransport(url, {
          requestInit: { headers },
          eventSourceInit: {
            fetch: (input, init) => fetch(input, { ...init, headers: { ...(init?.headers as Record<string, string>), ...headers } }),
          },
        })
      : new StreamableHTTPClientTransport(url, { requestInit: { headers } });

  const timeoutPromise = new Promise<never>((_, reject) => {
    const timer = setTimeout(() => reject(new Error(`MCP request timed out after ${MCP_TIMEOUT_MS}ms`)), MCP_TIMEOUT_MS);
    timer.unref();
  });

  try {
    await Promise.race([client.connect(transport), timeoutPromise]);
    return await Promise.race([fn(client), timeoutPromise]);
  } finally {
    await Promise.allSettled([client.close(), transport.close()]);
  }
}

/** Connect to a remote MCP server and discover its available tools. */
export async function discoverRemoteMcpTools(
  serverUrl: string,
  transportType: McpTransport,
  headers: Record<string, string>
): Promise<DiscoveredMcpTool[]> {
  return withMcpClient(serverUrl, transportType, headers, async (client) => {
    const response = await client.listTools();
    return (response.tools ?? []).map((tool) => ({
      name: tool.name,
      description: tool.description ?? "",
      inputSchema: (tool.inputSchema ?? { type: "object", properties: {} }) as Record<string, unknown>,
    }));
  });
}

/** Invoke a single tool on an authenticated remote MCP server. */
export async function executeRemoteMcpTool(
  serverUrl: string,
  transportType: McpTransport,
  headers: Record<string, string>,
  toolName: string,
  args: Record<string, unknown>
): Promise<unknown> {
  return withMcpClient(serverUrl, transportType, headers, async (client) => {
    const result = await client.callTool({ name: toolName, arguments: args });
    if (result.structuredContent) return result.structuredContent;
    const textParts = Array.isArray(result.content)
      ? result.content.filter((c) => c.type === "text").map((c) => String((c as { text?: string }).text ?? ""))
      : [];
    if (textParts.length === 1) {
      try {
        return JSON.parse(textParts[0]) as unknown;
      } catch {
        return { text: textParts[0], isError: Boolean(result.isError) };
      }
    }
    return { content: result.content, isError: Boolean(result.isError) };
  });
}
