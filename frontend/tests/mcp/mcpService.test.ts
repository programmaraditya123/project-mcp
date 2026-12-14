import { afterEach, describe, expect, it, vi } from "vitest";
import { createMcpServer, executeMcpTool, fetchMcpServers } from "../../services/mcpService";

vi.mock("@/services/apiClient", () => ({
  apiRequest: vi.fn(),
}));

import { apiRequest } from "@/services/apiClient";

describe("mcpService client", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("registers an authenticated MCP server and lists discovered tools", async () => {
    const mocked = vi.mocked(apiRequest);
    mocked.mockResolvedValueOnce({
      server: { id: "s1", name: "Video MCP", serverUrl: "https://video.example/mcp", transport: "streamable_http", authType: "bearer", hasAuth: true, authSummary: "Bearer token configured", enabled: true, discoveredTools: [{ name: "find_your_videos", description: "Find videos", inputSchema: { type: "object" } }], lastTestedAt: null, lastError: null, createdAt: "2026-12-14T00:00:00Z" },
    });

    const created = await createMcpServer({
      name: "Video MCP", serverUrl: "https://video.example/mcp", transport: "streamable_http", authType: "bearer", auth: { bearerToken: "secret-tok" },
    });
    expect(created.name).toBe("Video MCP");
    expect(created.discoveredTools[0].name).toBe("find_your_videos");
    expect(mocked).toHaveBeenCalledWith("/mcp/servers", expect.objectContaining({ method: "POST" }));
  });

  it("fetches user servers and executes a remote MCP tool", async () => {
    const mocked = vi.mocked(apiRequest);
    mocked.mockResolvedValueOnce({ servers: [] });
    expect(await fetchMcpServers()).toEqual([]);

    mocked.mockResolvedValueOnce({ serverName: "Video MCP", toolName: "update_video_tags", latencyMs: 12, howItWorks: "MCP call", result: { updated: true } });
    const exec = await executeMcpTool("s1", "update_video_tags", { video_id: "vid_101", tags: ["mcp"] });
    expect(exec.toolName).toBe("update_video_tags");
    expect(mocked).toHaveBeenLastCalledWith("/mcp/servers/s1/execute", {
      method: "POST",
      body: { toolName: "update_video_tags", arguments: { video_id: "vid_101", tags: ["mcp"] } },
    });
  });
});
