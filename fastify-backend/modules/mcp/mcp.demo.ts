import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

export const DEMO_VIDEO_MCP_TOKEN = "demo-video-token";

interface DemoVideo {
  video_id: string;
  title: string;
  tags: string[];
  description: string;
  views: number;
}

const DEMO_VIDEOS: DemoVideo[] = [
  { video_id: "vid_101", title: "Building MCP Servers with TypeScript", tags: ["mcp", "typescript"], description: "Step-by-step guide to MCP.", views: 4820 },
  { video_id: "vid_102", title: "Krutrim AI Streaming & Tool Calling", tags: ["ai", "krutrim"], description: "Live tool-calling architecture.", views: 3190 },
  { video_id: "vid_103", title: "Deploying Fastify on Catalyst AppSail", tags: ["fastify", "cloud"], description: "Serverless Node 22 deployment.", views: 1940 },
];

function createDemoVideoServer(): McpServer {
  const server = new McpServer({ name: "video-sharing-mcp", version: "1.0.0" });
  server.registerTool("find_your_videos", { description: "Find videos in your video sharing channel by optional search query.", inputSchema: { query: z.string().optional() } }, async ({ query }) => {
    const q = (query ?? "").trim().toLowerCase();
    const matches = q ? DEMO_VIDEOS.filter((v) => v.title.toLowerCase().includes(q) || v.tags.some((t) => t.includes(q))) : DEMO_VIDEOS;
    return { content: [{ type: "text", text: JSON.stringify({ count: matches.length, videos: matches }) }] };
  });
  server.registerTool("update_video_tags", { description: "Update tags on a specific video by video_id.", inputSchema: { video_id: z.string(), tags: z.array(z.string()) } }, async ({ video_id, tags }) => {
    const vid = DEMO_VIDEOS.find((v) => v.video_id === video_id);
    if (!vid) return { isError: true, content: [{ type: "text", text: JSON.stringify({ error: `Video ${video_id} not found` }) }] };
    vid.tags = tags;
    return { content: [{ type: "text", text: JSON.stringify({ updated: true, video: vid }) }] };
  });
  server.registerTool("update_video_description", { description: "Update description on a specific video by video_id.", inputSchema: { video_id: z.string(), description: z.string() } }, async ({ video_id, description }) => {
    const vid = DEMO_VIDEOS.find((v) => v.video_id === video_id);
    if (!vid) return { isError: true, content: [{ type: "text", text: JSON.stringify({ error: `Video ${video_id} not found` }) }] };
    vid.description = description;
    return { content: [{ type: "text", text: JSON.stringify({ updated: true, video: vid }) }] };
  });
  return server;
}

/** Handle authenticated Streamable HTTP requests for the built-in Video Sharing MCP server. */
export async function handleDemoVideoMcpRequest(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const authHeader = String(req.headers.authorization ?? "");
  if (authHeader !== `Bearer ${DEMO_VIDEO_MCP_TOKEN}`) {
    await reply.code(401).send({ error: "UNAUTHORIZED", message: "Valid Bearer token (demo-video-token) required" });
    return;
  }
  reply.hijack();
  const server = createDemoVideoServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  try {
    await server.connect(transport);
    await transport.handleRequest(req.raw, reply.raw, req.body);
  } finally {
    await Promise.allSettled([transport.close(), server.close()]);
  }
}
