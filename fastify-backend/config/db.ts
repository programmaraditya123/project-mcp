import { Pool } from "@neondatabase/serverless";
import type { AppEnv } from "./env.js";
import { ensureCoreSchema } from "./schema.js";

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

/** Ensure core Neon tables exist on startup. */
export async function ensureAuthSchema(db: DatabaseClient): Promise<void> {
  await ensureCoreSchema(db);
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
