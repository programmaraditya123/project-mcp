import { Pool } from "@neondatabase/serverless";
import type { AppEnv } from "./env.js";
import { ensureCoreSchema } from "./schema.js";

export type SqlQueryFn = <T extends Record<string, unknown>>(
  sql: string,
  params?: unknown[]
) => Promise<T[]>;

export interface DatabaseClient {
  pool: Pool;
  query: SqlQueryFn;
  withTransaction: <T>(fn: (txQuery: SqlQueryFn) => Promise<T>) => Promise<T>;
  close: () => Promise<void>;
}

/** Create a Neon PostgreSQL pool wrapper with typed query and transaction helpers. */
export function createDatabase(env: Pick<AppEnv, "DATABASE_URL">): DatabaseClient {
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    connectionTimeoutMillis: 5_000,
  });

  const query: SqlQueryFn = async <T extends Record<string, unknown>>(
    sql: string,
    params: unknown[] = []
  ): Promise<T[]> => {
    const result = await pool.query<T>(sql, params);
    return result.rows;
  };

  const withTransaction = async <T>(fn: (txQuery: SqlQueryFn) => Promise<T>): Promise<T> => {
    const client = await pool.connect();
    const txQuery: SqlQueryFn = async <R extends Record<string, unknown>>(
      sql: string,
      params: unknown[] = []
    ): Promise<R[]> => (await client.query<R>(sql, params)).rows;
    try {
      await client.query("BEGIN");
      const out = await fn(txQuery);
      await client.query("COMMIT");
      return out;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  };

  return { pool, query, withTransaction, close: async () => pool.end() };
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
