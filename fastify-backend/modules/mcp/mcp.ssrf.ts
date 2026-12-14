import dns from "node:dns/promises";
import net from "node:net";
import type { AppEnv } from "../../config/env.js";

const BLOCKED_HOSTS = new Set(["localhost", "metadata.google.internal", "metadata"]);

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

/** Return true if an IPv4 or IPv6 address points to loopback, private, link-local, or reserved space. */
export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().split("%")[0];
  if (net.isIPv4(ip)) return isBlockedIpv4(ip);
  if (!net.isIPv6(ip)) return true;
  if (ip === "::1" || ip === "::") return true;
  if (ip.startsWith("::ffff:")) return isBlockedIpv4(ip.slice(7));
  if (ip.startsWith("fc") || ip.startsWith("fd")) return true;
  if (ip.startsWith("fe8") || ip.startsWith("fe9") || ip.startsWith("fea") || ip.startsWith("feb")) return true;
  return false;
}

/** Validate remote MCP server URLs against SSRF, private IPs, and DNS rebinding. */
export function createSsrfGuard(
  env: Pick<AppEnv, "ALLOW_LOCAL_MCP" | "NODE_ENV" | "FASTIFY_PUBLIC_URL">,
  lookupFn: typeof dns.lookup = dns.lookup
) {
  const allowLocalOrigin = env.FASTIFY_PUBLIC_URL ? new URL(env.FASTIFY_PUBLIC_URL).origin : "";

  const assertSafeUrl = async (rawUrl: string): Promise<URL> => {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      throw Object.assign(new Error("Invalid MCP server URL"), { statusCode: 400, code: "INVALID_MCP_URL" });
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw Object.assign(new Error("Only HTTP/HTTPS MCP URLs are permitted"), { statusCode: 400, code: "INVALID_MCP_URL" });
    }
    if (env.ALLOW_LOCAL_MCP || env.NODE_ENV === "test" || (allowLocalOrigin && parsed.origin === allowLocalOrigin)) {
      return parsed;
    }
    const host = parsed.hostname.toLowerCase();
    if (BLOCKED_HOSTS.has(host) || host.endsWith(".localhost") || host.endsWith(".local")) {
      throw Object.assign(new Error("Access to local or internal hostnames is blocked"), { statusCode: 403, code: "SSRF_BLOCKED" });
    }
    if (net.isIP(host) && isPrivateOrReservedIp(host)) {
      throw Object.assign(new Error("Access to private or reserved IP ranges is blocked"), { statusCode: 403, code: "SSRF_BLOCKED" });
    }
    const records = await lookupFn(host, { all: true }).catch(() => []);
    if (!Array.isArray(records) || records.length === 0) {
      throw Object.assign(new Error("Could not resolve MCP server hostname"), { statusCode: 502, code: "SERVER_UNAVAILABLE" });
    }
    if (records.some((r) => isPrivateOrReservedIp(r.address))) {
      throw Object.assign(new Error("DNS resolved to blocked private/internal IP address"), { statusCode: 403, code: "SSRF_BLOCKED" });
    }
    return parsed;
  };

  /** Validate redirect targets safely without trusting arbitrary Location headers. */
  const assertSafeRedirect = async (baseUrl: URL, location: string): Promise<URL> => {
    const nextUrl = new URL(location, baseUrl);
    return assertSafeUrl(nextUrl.toString());
  };

  return { assertSafeUrl, assertSafeRedirect };
}
