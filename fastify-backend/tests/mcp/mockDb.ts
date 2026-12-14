import crypto from "node:crypto";
import { vi } from "vitest";
import type { DatabaseClient, SqlQueryFn } from "../../config/db.js";
import type { CredentialRow } from "../../modules/mcp/mcp.credentials.repo.js";
import type { OAuthSessionRow, OAuthTokenRow } from "../../modules/mcp/mcp.oauth.repo.js";
import type { McpServerRecord, McpToolRecord } from "../../modules/mcp/mcp.types.js";

/** In-memory relational Neon PostgreSQL mock for full MCP CRUD, OAuth, and tool lifecycle tests. */
export function createMockMcpDb(): DatabaseClient {
  const servers = new Map<string, McpServerRecord>();
  const creds = new Map<string, CredentialRow>();
  const oauthTokens = new Map<string, OAuthTokenRow>();
  const oauthSessions = new Map<string, OAuthSessionRow>();
  const tools = new Map<string, McpToolRecord>();

  const query: SqlQueryFn = vi.fn().mockImplementation(async (rawSql: string, p: unknown[] = []) => {
    const sql = rawSql.replace(/\s+/g, " ").trim();
    if (sql.startsWith("INSERT INTO mcp_servers")) {
      const r: McpServerRecord = {
        id: crypto.randomUUID(), user_id: String(p[0]), name: String(p[1]), description: p[2] ? String(p[2]) : null,
        server_url: String(p[3]), transport_type: p[4] as McpServerRecord["transport_type"], auth_type: p[5] as McpServerRecord["auth_type"],
        connection_status: "DISCONNECTED", server_info: null, protocol_version: null, last_connected_at: null, last_error: null,
        created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      };
      servers.set(r.id, r);
      return [r];
    }
    if (sql.includes("FROM mcp_servers WHERE user_id = $1")) return [...servers.values()].filter((s) => s.user_id === String(p[0]));
    if (sql.includes("FROM mcp_servers WHERE id = $1 AND user_id = $2")) { const s = servers.get(String(p[0])); return s && s.user_id === String(p[1]) ? [s] : []; }
    if (sql.startsWith("UPDATE mcp_servers SET name=$3")) {
      const s = servers.get(String(p[0])); if (!s || s.user_id !== String(p[1])) return [];
      Object.assign(s, { name: String(p[2]), description: p[3] as string | null, server_url: String(p[4]), transport_type: p[5], auth_type: p[6], updated_at: new Date().toISOString() });
      return [s];
    }
    if (sql.startsWith("UPDATE mcp_servers SET connection_status = $3")) {
      const s = servers.get(String(p[0])); if (!s || s.user_id !== String(p[1])) return [];
      Object.assign(s, { connection_status: p[2], last_error: p[3], ...(p[4] ? { server_info: JSON.parse(String(p[4])) } : {}), ...(p[5] ? { protocol_version: p[5] } : {}), ...(p[6] ? { last_connected_at: new Date().toISOString() } : {}), updated_at: new Date().toISOString() });
      return [s];
    }
    if (sql.startsWith("DELETE FROM mcp_servers WHERE id=$1")) { const ok = servers.get(String(p[0]))?.user_id === String(p[1]) && servers.delete(String(p[0])); return ok ? [{ id: p[0] }] : []; }
    if (sql.startsWith("INSERT INTO mcp_credentials")) { creds.set(String(p[0]), { connection_id: String(p[0]), user_id: String(p[1]), encrypted_credentials: String(p[2]), encryption_version: String(p[3]) }); return []; }
    if (sql.includes("FROM mcp_credentials WHERE connection_id=$1")) { const c = creds.get(String(p[0])); return c && c.user_id === String(p[1]) ? [c] : []; }
    if (sql.includes("FROM mcp_credentials WHERE user_id=$1")) return [...creds.values()].filter((c) => c.user_id === String(p[0]));
    if (sql.startsWith("DELETE FROM mcp_credentials")) { if (creds.get(String(p[0]))?.user_id === String(p[1])) creds.delete(String(p[0])); return []; }
    if (sql.startsWith("INSERT INTO mcp_oauth_tokens")) {
      const prev = oauthTokens.get(String(p[0]));
      oauthTokens.set(String(p[0]), {
        connection_id: String(p[0]), user_id: String(p[1]),
        encrypted_access_token: (p[2] as string | null) ?? prev?.encrypted_access_token ?? null,
        encrypted_refresh_token: (p[3] as string | null) ?? prev?.encrypted_refresh_token ?? null,
        encrypted_client_info: (p[4] as string | null) ?? prev?.encrypted_client_info ?? null,
        encryption_version: String(p[5]), token_type: String(p[6]), scopes: (p[7] as string | null) ?? prev?.scopes ?? null,
        expires_at: p[8] ? new Date(p[8] as Date).toISOString() : null,
      });
      return [];
    }
    if (sql.includes("FROM mcp_oauth_tokens WHERE connection_id=$1")) { const o = oauthTokens.get(String(p[0])); return o && o.user_id === String(p[1]) ? [o] : []; }
    if (sql.includes("FROM mcp_oauth_tokens WHERE user_id=$1")) return [...oauthTokens.values()].filter((o) => o.user_id === String(p[0]) && o.encrypted_access_token);
    if (sql.startsWith("UPDATE mcp_oauth_tokens SET encrypted_access_token=NULL")) { const o = oauthTokens.get(String(p[0])); if (o && o.user_id === String(p[1])) { o.encrypted_access_token = null; o.encrypted_refresh_token = null; o.expires_at = null; } return []; }
    if (sql.startsWith("DELETE FROM mcp_oauth_tokens")) { if (oauthTokens.get(String(p[0]))?.user_id === String(p[1])) oauthTokens.delete(String(p[0])); return []; }
    if (sql.startsWith("INSERT INTO mcp_oauth_sessions")) { oauthSessions.set(String(p[2]), { id: crypto.randomUUID(), user_id: String(p[0]), connection_id: String(p[1]), state_hash: String(p[2]), encrypted_code_verifier: String(p[3]), redirect_uri: String(p[4]), expires_at: new Date(p[5] as Date).toISOString() }); return []; }
    if (sql.startsWith("DELETE FROM mcp_oauth_sessions WHERE state_hash")) { const row = oauthSessions.get(String(p[0])); if (!row) return []; oauthSessions.delete(String(p[0])); return new Date(row.expires_at) > new Date() ? [row] : []; }
    if (sql.startsWith("DELETE FROM mcp_oauth_sessions WHERE connection_id=$1")) { for (const [k, s] of oauthSessions) if (s.connection_id === p[0] && s.user_id === p[1]) oauthSessions.delete(k); return []; }
    if (sql.includes("FROM mcp_tools WHERE connection_id = $1")) return [...tools.values()].filter((t) => t.connection_id === String(p[0])).sort((a, b) => a.tool_name.localeCompare(b.tool_name));
    if (sql.includes("FROM mcp_tools t INNER JOIN mcp_servers s ON s.id = t.connection_id WHERE t.id = $1")) { const t = tools.get(String(p[0])); const s = t ? servers.get(t.connection_id) : null; return t && s && s.user_id === String(p[1]) ? [{ ...t, server_name: s.name }] : []; }
    if (sql.includes("FROM mcp_tools t INNER JOIN mcp_servers s ON s.id = t.connection_id WHERE s.user_id = $1")) return [...tools.values()].filter((t) => t.is_enabled && servers.get(t.connection_id)?.user_id === p[0] && ["CONNECTED", "TOOLS_AVAILABLE", "DISCONNECTED", "TOKEN_EXPIRED"].includes(servers.get(t.connection_id)!.connection_status)).map((t) => ({ ...t, server_name: servers.get(t.connection_id)!.name }));
    if (sql.startsWith("DELETE FROM mcp_tools WHERE connection_id = $1 AND NOT")) { const keep = new Set(p[1] as string[]); for (const [k, t] of tools) if (t.connection_id === p[0] && !keep.has(t.tool_name)) tools.delete(k); return []; }
    if (sql.startsWith("DELETE FROM mcp_tools WHERE connection_id = $1")) { for (const [k, t] of tools) if (t.connection_id === p[0]) tools.delete(k); return []; }
    if (sql.startsWith("INSERT INTO mcp_tools")) {
      const prev = [...tools.values()].find((t) => t.connection_id === p[0] && t.tool_name === p[1]);
      const rec: McpToolRecord = { id: prev?.id ?? crypto.randomUUID(), connection_id: String(p[0]), tool_name: String(p[1]), tool_title: p[2] as string | null, description: String(p[3]), input_schema: JSON.parse(String(p[4])), annotations: p[5] ? JSON.parse(String(p[5])) : null, is_enabled: prev ? prev.is_enabled : Boolean(p[6]) };
      tools.set(rec.id, rec);
      return [];
    }
    if (sql.startsWith("UPDATE mcp_tools t SET is_enabled")) { const t = tools.get(String(p[0])); const s = t ? servers.get(t.connection_id) : null; if (!t || !s || s.user_id !== String(p[1])) return []; t.is_enabled = Boolean(p[2]); return [t]; }
    return [];
  });

  return { pool: {} as DatabaseClient["pool"], close: vi.fn().mockResolvedValue(undefined), query, withTransaction: async <T>(fn: (tx: SqlQueryFn) => Promise<T>) => fn(query) } as unknown as DatabaseClient;
}
