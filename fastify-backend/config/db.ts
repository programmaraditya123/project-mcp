import { Pool } from "@neondatabase/serverless";
import type { AppEnv } from "./env.js";

export interface DatabaseClient {
  pool: Pool;
  query: <T extends Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;
  close: () => Promise<void>;
}

/** Create a Neon PostgreSQL pool wrapper with typed query helper. */
export function createDatabase(env: Pick<AppEnv, "DATABASE_URL">): DatabaseClient {
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    connectionTimeoutMillis: 5_000,
  });

  const query = async <T extends Record<string, unknown>>(
    sql: string,
    params: unknown[] = []
  ): Promise<T[]> => {
    const result = await pool.query<T>(sql, params);
    return result.rows;
  };

  return {
    pool,
    query,
    close: async () => {
      await pool.end();
    },
  };
}

/** Ensure core Google auth and refresh token tables exist in Neon. */
export async function ensureAuthSchema(db: DatabaseClient): Promise<void> {
  await db.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      google_sub TEXT UNIQUE NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      username VARCHAR(32) UNIQUE,
      display_name VARCHAR(120) NOT NULL,
      avatar_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT UNIQUE NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      revoked_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

/** Check Neon PostgreSQL connectivity for health probes. */
export async function pingDatabase(db: DatabaseClient): Promise<boolean> {
  try {
    await db.query("SELECT 1 AS ok");
    return true;
  } catch {
    return false;
  }
}
