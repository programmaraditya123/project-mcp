import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";
import fp from "fastify-plugin";
import type { FastifyInstance } from "fastify";

export type NeonQueryExecutor = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

export interface NeonDbClient {
  isConfigured: boolean;
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  initSchema(): Promise<void>;
}

export interface NeonPluginOptions {
  connectionString?: string;
  executor?: NeonQueryExecutor;
  autoInitSchema?: boolean;
}

declare module "fastify" {
  interface FastifyInstance { neondb: NeonDbClient; }
}

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_CANDIDATES = [
  path.resolve(CURRENT_DIR, "../db/schema.sql"),
  path.resolve(CURRENT_DIR, "../../db/schema.sql"),
];

async function readSchemaSql(): Promise<string> {
  for (const candidate of SCHEMA_CANDIDATES) {
    try { return await fs.readFile(candidate, "utf8"); } catch { /* try next path */ }
  }
  throw new Error("Could not locate db/schema.sql");
}

function createUnconfiguredError(): Error {
  return Object.assign(new Error("Neon database is not configured"), { statusCode: 503, code: "NEON_NOT_CONFIGURED" });
}

async function neondbPlugin(app: FastifyInstance, options: NeonPluginOptions = {}): Promise<void> {
  const connectionString = options.connectionString ?? process.env.DATABASE_URL;
  const sqlClient = !options.executor && connectionString ? neon(connectionString) : null;
  const execute: NeonQueryExecutor | null = options.executor
    ? options.executor
    : sqlClient
      ? async (text, params = []) => (await sqlClient.query(text, params)) as Record<string, unknown>[]
      : null;

  const neondb: NeonDbClient = {
    isConfigured: execute !== null,
    async query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
      if (!execute) throw createUnconfiguredError();
      return (await execute(text, params)) as T[];
    },
    async initSchema(): Promise<void> {
      if (!execute) return;
      const ddl = await readSchemaSql();
      const statements = ddl.split(";").map((stmt) => stmt.trim()).filter((stmt) => stmt.length > 0);
      for (const statement of statements) await execute(statement);
      app.log.info({ statements: statements.length }, "Neon PostgreSQL auth schema initialized");
    },
  };

  app.decorate("neondb", neondb);
  if (options.autoInitSchema && neondb.isConfigured) {
    try {
      await neondb.initSchema();
    } catch (err) {
      app.log.error({ err }, "Failed to auto-initialize Neon schema on startup");
    }
  }
}

export default fp(neondbPlugin, { name: "neondb-plugin" });
