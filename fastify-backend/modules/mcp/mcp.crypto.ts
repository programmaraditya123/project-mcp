import crypto from "node:crypto";
import type { McpAuthConfig, McpAuthType } from "./mcp.types.js";

const ALGO = "aes-256-gcm";

function deriveKey(secret: string): Buffer {
  return crypto.createHash("sha256").update(secret).digest();
}

/** Encrypt per-user MCP server credentials using AES-256-GCM. */
export function encryptMcpAuth(auth: McpAuthConfig | undefined, secret: string): string | null {
  if (!auth) return null;
  const hasContent = Boolean(auth.bearerToken || auth.apiKeyValue || (auth.customHeaders && Object.keys(auth.customHeaders).length > 0));
  if (!hasContent) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, deriveKey(secret), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(auth), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

/** Decrypt stored MCP credentials back into memory for outbound SDK calls only. */
export function decryptMcpAuth(payload: string | null, secret: string): McpAuthConfig {
  if (!payload) return {};
  try {
    const [ivB64, tagB64, dataB64] = payload.split(".");
    if (!ivB64 || !tagB64 || !dataB64) return {};
    const decipher = crypto.createDecipheriv(ALGO, deriveKey(secret), Buffer.from(ivB64, "base64url"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    const json = Buffer.concat([decipher.update(Buffer.from(dataB64, "base64url")), decipher.final()]).toString("utf8");
    return JSON.parse(json) as McpAuthConfig;
  } catch {
    return {};
  }
}

/** Convert decrypted auth config into outbound HTTP headers for MCP transport. */
export function buildAuthHeaders(authType: McpAuthType, auth: McpAuthConfig): Record<string, string> {
  if (authType === "bearer" && auth.bearerToken) {
    return { authorization: `Bearer ${auth.bearerToken}` };
  }
  if (authType === "api_key" && auth.apiKeyValue) {
    return { [auth.apiKeyHeader || "x-api-key"]: auth.apiKeyValue };
  }
  if (authType === "custom_headers" && auth.customHeaders) {
    return { ...auth.customHeaders };
  }
  return {};
}

/** Build masked auth label safe for UI display. */
export function summarizeMcpAuth(authType: McpAuthType, hasEncrypted: boolean): string {
  if (authType === "none" || !hasEncrypted) return "No auth";
  if (authType === "bearer") return "Bearer token configured";
  if (authType === "api_key") return "API key configured";
  return "Custom headers configured";
}
