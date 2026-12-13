import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import { createDatabase, ensureAuthSchema, type DatabaseClient } from "../config/db.js";
import type { AppEnv } from "../config/env.js";

declare module "fastify" {
  interface FastifyInstance {
    db: DatabaseClient;
  }
}

export interface DatabasePluginOptions {
  env: Pick<AppEnv, "DATABASE_URL">;
  dbClient?: DatabaseClient;
  skipSchemaInit?: boolean;
}

/** Fastify plugin that attaches Neon PostgreSQL client and ensures auth tables exist. */
const databasePlugin: FastifyPluginAsync<DatabasePluginOptions> = async (
  fastify: FastifyInstance,
  opts: DatabasePluginOptions
) => {
  const db = opts.dbClient ?? createDatabase(opts.env);

  if (!opts.skipSchemaInit) {
    try {
      await ensureAuthSchema(db);
    } catch (err) {
      fastify.log.warn({ err }, "Could not initialize Neon schema on boot");
    }
  }

  fastify.decorate("db", db);

  fastify.addHook("onClose", async () => {
    await db.close();
  });
};

(databasePlugin as FastifyPluginAsync<DatabasePluginOptions> & Record<symbol, boolean>)[
  Symbol.for("skip-override")
] = true;

export default databasePlugin;
