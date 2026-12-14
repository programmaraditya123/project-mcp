import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../../next.config";

vi.mock("@/stores/authStore", () => ({
  useAuthStore: {
    getState: () => ({ accessToken: null, clearSession: vi.fn(), setSession: vi.fn() }),
  },
}));

describe("same-origin API proxy and COOP headers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("uses relative /api/v1 base URL in browser context", async () => {
    vi.stubGlobal("window", {});
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://example.invalid/api/v1");
    const { API_BASE_URL } = await import("../../services/apiClient");
    expect(API_BASE_URL).toBe("/api/v1");
  });

  it("rewrites /api/v1/:path* to the configured AppSail backend in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("MCP_BACKEND_URL", "");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    const rules = await nextConfig.rewrites?.();
    expect(rules).toEqual([
      {
        source: "/api/v1/:path*",
        destination:
          "https://project-mcp-fastify-50048929163.development.catalystappsail.in/api/v1/:path*",
      },
      {
        source: "/api/mcp/:path*",
        destination:
          "https://project-mcp-fastify-50048929163.development.catalystappsail.in/api/mcp/:path*",
      },
    ]);
  });

  it("sets Cross-Origin-Opener-Policy to same-origin-allow-popups for Google OAuth", async () => {
    const headerRules = await nextConfig.headers?.();
    expect(headerRules).toEqual([
      {
        source: "/(.*)",
        headers: [
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
        ],
      },
    ]);
  });
});
