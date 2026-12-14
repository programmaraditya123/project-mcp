import { afterEach, describe, expect, it, vi } from "vitest";
import { connectMcpServer, createMcpServer, executeMcpToolById, fetchMcpServers, toggleMcpTool } from "../../services/mcpService";

vi.mock("@/services/apiClient", () => ({
  apiRequest: vi.fn(),
}));

import { apiRequest } from "@/services/apiClient";

describe("mcpService universal client", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("registers an authenticated MCP server and connects tools", async () => {
    const mocked = vi.mocked(apiRequest);
    mocked.mockResolvedValueOnce({
      server: { id: "s1", name: "Video MCP", description: null, serverUrl: "https://video.example/mcp", transportType: "streamable_http", authType: "api_key", connectionStatus: "TOOLS_AVAILABLE", hasCredentials: true, authSummary: "API Key (Authorization)", serverInfo: null, protocolVersion: "1.0.0", toolCount: 1, lastConnectedAt: null, lastError: null, createdAt: "2026-12-14T00:00:00Z" },
      tools: [{ id: "t1", connection_id: "s1", tool_name: "find_your_videos", tool_title: null, description: "Find videos", input_schema: { type: "object" }, is_enabled: true }],
    });

    const created = await createMcpServer({
      name: "Video MCP", serverUrl: "https://video.example/mcp", transportType: "streamable_http", authType: "api_key", credentials: { apiKey: "secret-tok" },
    });
    expect(created.server.name).toBe("Video MCP");
    expect(created.tools[0].tool_name).toBe("find_your_videos");
    expect(mocked).toHaveBeenCalledWith("/mcp/servers", expect.objectContaining({ method: "POST" }));
  });

  it("fetches servers, toggles tools, and executes tools by ID", async () => {
    const mocked = vi.mocked(apiRequest);
    mocked.mockResolvedValueOnce({ servers: [] });
    expect(await fetchMcpServers()).toEqual([]);

    mocked.mockResolvedValueOnce({ server: { id: "s1", connectionStatus: "TOOLS_AVAILABLE" }, tools: [] });
    expect((await connectMcpServer("s1")).server.connectionStatus).toBe("TOOLS_AVAILABLE");

    mocked.mockResolvedValueOnce({ tool: { id: "t1", is_enabled: false } });
    expect((await toggleMcpTool("t1", false)).is_enabled).toBe(false);

    mocked.mockResolvedValueOnce({ server: "Video MCP", tool: "update_video_tags", resultText: "ok", isError: false, content: [] });
    const exec = await executeMcpToolById("t1", { video_id: "vid_101", tags: ["mcp"] });
    expect(exec.tool).toBe("update_video_tags");
    expect(mocked).toHaveBeenLastCalledWith("/mcp/tools/t1/execute", {
      method: "POST",
      body: { arguments: { video_id: "vid_101", tags: ["mcp"] } },
    });
  });
});
