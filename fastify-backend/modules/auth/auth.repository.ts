import type { DatabaseClient } from "../../config/db.js";
import type { GoogleTokenClaims, UserRecord } from "./auth.types.js";

/** Find a user in Neon PostgreSQL by their immutable Google sub ID. */
export async function findUserByGoogleSub(
  db: DatabaseClient,
  googleSub: string
): Promise<UserRecord | null> {
  const rows = await db.query<UserRecord>(
    `SELECT id, google_sub, email, username, display_name, avatar_url, created_at, updated_at
     FROM users WHERE google_sub = $1 LIMIT 1`,
    [googleSub]
  );
  return rows[0] ?? null;
}

/** Find a user in Neon PostgreSQL by primary UUID. */
export async function findUserById(
  db: DatabaseClient,
  userId: string
): Promise<UserRecord | null> {
  const rows = await db.query<UserRecord>(
    `SELECT id, google_sub, email, username, display_name, avatar_url, created_at, updated_at
     FROM users WHERE id = $1 LIMIT 1`,
    [userId]
  );
  return rows[0] ?? null;
}

/** Check whether a lowercase username already exists in Neon PostgreSQL. */
export async function usernameExistsInDb(
  db: DatabaseClient,
  username: string
): Promise<boolean> {
  const rows = await db.query<{ exists: number }>(
    `SELECT 1 AS exists FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1`,
    [username]
  );
  return rows.length > 0;
}

/** Upsert a Google-authenticated user into Neon PostgreSQL. */
export async function upsertGoogleUser(
  db: DatabaseClient,
  claims: GoogleTokenClaims
): Promise<UserRecord> {
  const rows = await db.query<UserRecord>(
    `INSERT INTO users (google_sub, email, display_name, avatar_url)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (google_sub) DO UPDATE
       SET email = EXCLUDED.email,
           display_name = EXCLUDED.display_name,
           avatar_url = EXCLUDED.avatar_url,
           updated_at = now()
     RETURNING id, google_sub, email, username, display_name, avatar_url, created_at, updated_at`,
    [claims.sub, claims.email, claims.name, claims.picture]
  );
  return rows[0];
}

/** Assign or update a unique username for the given user ID. */
export async function setUsernameForUser(
  db: DatabaseClient,
  userId: string,
  username: string
): Promise<UserRecord | null> {
  const rows = await db.query<UserRecord>(
    `UPDATE users SET username = $2, updated_at = now()
     WHERE id = $1
     RETURNING id, google_sub, email, username, display_name, avatar_url, created_at, updated_at`,
    [userId, username]
  );
  return rows[0] ?? null;
}
