import type { NextConfig } from "next";

const PROD_BACKEND_URL =
  "https://project-mcp-fastify-50048929163.development.catalystappsail.in/api/v1";
const DEV_BACKEND_URL = "http://127.0.0.1:4000/api/v1";

/** Normalize upstream Fastify API base URL so rewrites always target /api/v1. */
function resolveBackendApiBase(): string {
  const configured =
    process.env.MCP_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV === "production" ? PROD_BACKEND_URL : DEV_BACKEND_URL);
  const trimmed = configured.replace(/\/+$/, "");
  return trimmed.endsWith("/api/v1") ? trimmed : `${trimmed}/api/v1`;
}

/** Build the proxy rewrite rules forwarding /api/v1 requests to Fastify. */
function buildRewrites() {
  const backend = resolveBackendApiBase();
  return [
    {
      source: "/api/v1/:path*",
      destination: `${backend}/:path*`,
    },
  ];
}

/** Build baseline HTTP headers returned on every frontend route. */
function buildHeaders() {
  return [
    {
      source: "/(.*)",
      headers: [
        {
          key: "X-Content-Type-Options",
          value: "nosniff",
        },
      ],
    },
  ];
}

const nextConfig: NextConfig = {
  rewrites: async () => buildRewrites(),
  headers: async () => buildHeaders(),
  reactCompiler: true,
};

export default nextConfig;
