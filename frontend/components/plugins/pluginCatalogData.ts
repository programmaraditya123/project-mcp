import type { McpAuthType, McpServerItem, McpTransport } from "@/types/mcp.types";

export interface McpPluginPreset {
  id: string;
  section: "popular" | "new";
  name: string;
  description: string;
  serverUrl: string;
  transportType: McpTransport;
  authType: McpAuthType;
  glyph: string;
  badgeBg: string;
  badgeFg: string;
  demoToken?: string;
}

const DEMO_API_BASE =
  typeof window !== "undefined" && window.location.hostname === "localhost"
    ? "http://127.0.0.1:4000"
    : "https://project-mcp-fastify-50048929163.development.catalystappsail.in";

export const MCP_PLUGIN_PRESETS: McpPluginPreset[] = [
  { id: "github", section: "popular", name: "GitHub", glyph: "github", description: "Triage PRs, issues, CI, and publish flows", serverUrl: "https://api.githubcopilot.com/mcp/", transportType: "streamable_http", authType: "oauth2_1", badgeBg: "#111827", badgeFg: "#ffffff" },
  { id: "canva", section: "popular", name: "Canva", glyph: "canva", description: "Create, review, edit designs", serverUrl: "https://mcp.canva.com/mcp", transportType: "streamable_http", authType: "oauth2_1", badgeBg: "#00c4cc", badgeFg: "#ffffff" },
  { id: "notion", section: "popular", name: "Notion", glyph: "notion", description: "Create docs, tasks, databases", serverUrl: "https://mcp.notion.com/mcp", transportType: "streamable_http", authType: "oauth2_1", badgeBg: "#f4f4f5", badgeFg: "#111827" },
  { id: "gmail", section: "popular", name: "Gmail", glyph: "gmail", description: "Read and manage Gmail", serverUrl: "https://gmail.mcp.example.com/mcp", transportType: "streamable_http", authType: "oauth2_1", badgeBg: "#fef2f2", badgeFg: "#dc2626" },
  { id: "data", section: "popular", name: "Data", glyph: "data", description: "Answer questions with data", serverUrl: "https://data.mcp.example.com/mcp", transportType: "streamable_http", authType: "api_key", badgeBg: "#eff6ff", badgeFg: "#2563eb" },
  { id: "vercel", section: "popular", name: "Vercel", glyph: "vercel", description: "Build and deploy apps", serverUrl: "https://mcp.vercel.com", transportType: "streamable_http", authType: "oauth2_1", badgeBg: "#111827", badgeFg: "#ffffff" },
  { id: "video-demo", section: "new", name: "Video Sharing Platform MCP", glyph: "video", description: "Live demo video catalog, tagging, and metadata", serverUrl: `${DEMO_API_BASE}/api/mcp/demo/video`, transportType: "streamable_http", authType: "api_key", badgeBg: "#eef2ff", badgeFg: "#4f46e5", demoToken: "demo-video-token" },
  { id: "linear", section: "new", name: "Linear", glyph: "linear", description: "Plan sprints, issues, and roadmaps", serverUrl: "https://mcp.linear.app/mcp", transportType: "streamable_http", authType: "oauth2_1", badgeBg: "#312e81", badgeFg: "#e0e7ff" },
  { id: "figma", section: "new", name: "Figma", glyph: "figma", description: "Inspect components, tokens, and specs", serverUrl: "https://mcp.figma.com/mcp", transportType: "streamable_http", authType: "oauth2_1", badgeBg: "#18181b", badgeFg: "#f472b6" },
  { id: "cloudflare", section: "new", name: "Cloudflare", glyph: "cloudflare", description: "Manage Workers, KV, and edge deployments", serverUrl: "https://bindings.mcp.cloudflare.com/mcp", transportType: "streamable_http", authType: "oauth2_1", badgeBg: "#fff7ed", badgeFg: "#ea580c" },
];

/** Matches a catalog preset against already-configured user MCP servers. */
export function findMatchingServer(preset: McpPluginPreset, servers: McpServerItem[]): McpServerItem | undefined {
  const target = preset.name.toLowerCase();
  return servers.find((s) => s.name.toLowerCase() === target || s.serverUrl === preset.serverUrl);
}

/** Filters plugin presets by section, search text, and connected-only toggle. */
export function filterPluginPresets(
  section: "popular" | "new",
  query: string,
  connectedOnly: boolean,
  servers: McpServerItem[]
): McpPluginPreset[] {
  const q = query.trim().toLowerCase();
  return MCP_PLUGIN_PRESETS.filter((p) => {
    if (p.section !== section) return false;
    if (q && !p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) return false;
    return !connectedOnly || Boolean(findMatchingServer(p, servers));
  });
}
