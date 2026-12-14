import type { SqlQueryFn } from "../../config/db.js";

export interface CredentialRow {
  connection_id: string;
  user_id: string;
  encrypted_credentials: string;
  encryption_version: string;
}

/** Upsert encrypted static/JWT/API-key/Basic credentials for one connection. */
export async function upsertEncryptedCredentials(
  query: SqlQueryFn,
  input: { connectionId: string; userId: string; encrypted: string; version: string }
): Promise<void> {
  await query(
    `INSERT INTO mcp_credentials (connection_id, user_id, encrypted_credentials, encryption_version)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (connection_id) DO UPDATE SET
       encrypted_credentials = EXCLUDED.encrypted_credentials,
       encryption_version = EXCLUDED.encryption_version,
       updated_at = now()`,
    [input.connectionId, input.userId, input.encrypted, input.version]
  );
}

/** Load encrypted credentials scoped by connection + user ownership. */
export async function findEncryptedCredentials(query: SqlQueryFn, connectionId: string, userId: string): Promise<CredentialRow | null> {
  const rows = await query<CredentialRow & Record<string, unknown>>(
    `SELECT connection_id, user_id, encrypted_credentials, encryption_version FROM mcp_credentials WHERE connection_id=$1 AND user_id=$2`,
    [connectionId, userId]
  );
  return rows[0] ?? null;
}

/** Delete all credentials, OAuth tokens, and pending OAuth sessions for a connection. */
export async function deleteAllConnectionAuth(query: SqlQueryFn, connectionId: string, userId: string): Promise<void> {
  await query(`DELETE FROM mcp_credentials WHERE connection_id=$1 AND user_id=$2`, [connectionId, userId]);
  await query(`DELETE FROM mcp_oauth_tokens WHERE connection_id=$1 AND user_id=$2`, [connectionId, userId]);
  await query(`DELETE FROM mcp_oauth_sessions WHERE connection_id=$1 AND user_id=$2`, [connectionId, userId]);
}

/** List connection IDs owned by user that have stored static or OAuth credentials. */
export async function listAuthedConnectionIds(query: SqlQueryFn, userId: string): Promise<Set<string>> {
  const credRows = await query<{ connection_id: string }>(`SELECT connection_id FROM mcp_credentials WHERE user_id=$1`, [userId]);
  const oauthRows = await query<{ connection_id: string }>(`SELECT connection_id FROM mcp_oauth_tokens WHERE user_id=$1 AND encrypted_access_token IS NOT NULL`, [userId]);
  return new Set([...credRows.map((r) => r.connection_id), ...oauthRows.map((r) => r.connection_id)]);
}
