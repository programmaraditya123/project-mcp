import type { DatabaseClient } from "../../config/db.js";

export interface RefreshTokenRecord extends Record<string, unknown> {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
}

/** Persist a hashed refresh token record for a user session in Neon. */
export async function storeRefreshToken(
  db: DatabaseClient,
  userId: string,
  tokenHash: string,
  expiresAt: Date
): Promise<void> {
  await db.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt.toISOString()]
  );
}

/** Look up an active, non-revoked, unexpired refresh token by SHA-256 hash. */
export async function findActiveRefreshToken(
  db: DatabaseClient,
  tokenHash: string
): Promise<RefreshTokenRecord | null> {
  const rows = await db.query<RefreshTokenRecord>(
    `SELECT id, user_id, token_hash, expires_at, revoked_at
     FROM refresh_tokens
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()
     LIMIT 1`,
    [tokenHash]
  );
  return rows[0] ?? null;
}

/** Revoke a single refresh token hash on rotation or logout. */
export async function revokeRefreshToken(
  db: DatabaseClient,
  tokenHash: string
): Promise<void> {
  await db.query(
    `UPDATE refresh_tokens SET revoked_at = now()
     WHERE token_hash = $1 AND revoked_at IS NULL`,
    [tokenHash]
  );
}

/** Revoke all refresh tokens belonging to a user. */
export async function revokeAllUserTokens(
  db: DatabaseClient,
  userId: string
): Promise<void> {
  await db.query(
    `UPDATE refresh_tokens SET revoked_at = now()
     WHERE user_id = $1 AND revoked_at IS NULL`,
    [userId]
  );
}
