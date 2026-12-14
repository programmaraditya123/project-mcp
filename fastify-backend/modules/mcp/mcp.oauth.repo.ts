import type { SqlQueryFn } from "../../config/db.js";

export interface OAuthTokenRow {
  connection_id: string;
  user_id: string;
  encrypted_access_token: string | null;
  encrypted_refresh_token: string | null;
  encrypted_client_info: string | null;
  encryption_version: string;
  token_type: string;
  scopes: string | null;
  expires_at: string | null;
}

export interface OAuthSessionRow {
  id: string;
  user_id: string;
  connection_id: string;
  state_hash: string;
  encrypted_code_verifier: string;
  redirect_uri: string;
  expires_at: string;
}

/** Upsert encrypted OAuth 2.1 access/refresh tokens and client registration info. */
export async function upsertOAuthTokens(
  query: SqlQueryFn,
  input: {
    connectionId: string; userId: string; accessToken: string | null; refreshToken: string | null;
    clientInfo: string | null; version: string; tokenType: string; scopes: string | null; expiresAt: Date | null;
  }
): Promise<void> {
  await query(
    `INSERT INTO mcp_oauth_tokens (connection_id, user_id, encrypted_access_token, encrypted_refresh_token, encrypted_client_info, encryption_version, token_type, scopes, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (connection_id) DO UPDATE SET
       encrypted_access_token = COALESCE(EXCLUDED.encrypted_access_token, mcp_oauth_tokens.encrypted_access_token),
       encrypted_refresh_token = COALESCE(EXCLUDED.encrypted_refresh_token, mcp_oauth_tokens.encrypted_refresh_token),
       encrypted_client_info = COALESCE(EXCLUDED.encrypted_client_info, mcp_oauth_tokens.encrypted_client_info),
       encryption_version = EXCLUDED.encryption_version,
       token_type = EXCLUDED.token_type,
       scopes = COALESCE(EXCLUDED.scopes, mcp_oauth_tokens.scopes),
       expires_at = EXCLUDED.expires_at,
       updated_at = now()`,
    [input.connectionId, input.userId, input.accessToken, input.refreshToken, input.clientInfo, input.version, input.tokenType, input.scopes, input.expiresAt]
  );
}

/** Load encrypted OAuth tokens scoped by connection + user ownership. */
export async function findOAuthTokens(query: SqlQueryFn, connectionId: string, userId: string): Promise<OAuthTokenRow | null> {
  const rows = await query<OAuthTokenRow & Record<string, unknown>>(
    `SELECT connection_id, user_id, encrypted_access_token, encrypted_refresh_token, encrypted_client_info, encryption_version, token_type, scopes, expires_at
     FROM mcp_oauth_tokens WHERE connection_id=$1 AND user_id=$2`,
    [connectionId, userId]
  );
  return rows[0] ?? null;
}

/** Store a short-lived PKCE S256 OAuth authorization session. */
export async function createOAuthSession(
  query: SqlQueryFn,
  input: { userId: string; connectionId: string; stateHash: string; encryptedCodeVerifier: string; redirectUri: string; expiresAt: Date }
): Promise<void> {
  await query(
    `INSERT INTO mcp_oauth_sessions (user_id, connection_id, state_hash, encrypted_code_verifier, redirect_uri, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [input.userId, input.connectionId, input.stateHash, input.encryptedCodeVerifier, input.redirectUri, input.expiresAt]
  );
}

/** Consume and delete an OAuth PKCE session atomically by state hash. */
export async function consumeOAuthSession(query: SqlQueryFn, stateHash: string): Promise<OAuthSessionRow | null> {
  const rows = await query<OAuthSessionRow & Record<string, unknown>>(
    `DELETE FROM mcp_oauth_sessions WHERE state_hash = $1 AND expires_at > now()
     RETURNING id, user_id, connection_id, state_hash, encrypted_code_verifier, redirect_uri, expires_at`,
    [stateHash]
  );
  return rows[0] ?? null;
}
