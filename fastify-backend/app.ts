import fastifyCookie from "@fastify/cookie";
import fastifyCors from "@fastify/cors";
import fastifyRateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import { pingDatabase, type DatabaseClient } from "./config/db.js";
import type { AppEnv } from "./config/env.js";
import { pingRedis, type RedisClient } from "./config/redis.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import type { GoogleTokenVerifier } from "./modules/auth/google.verifier.js";
import { chatRoutes } from "./modules/chat/chat.routes.js";
import { mcpRoutes } from "./modules/mcp/mcp.routes.js";
import { createMcpService } from "./modules/mcp/mcp.service.js";
import authPlugin from "./plugins/auth.plugin.js";
import bloomPlugin from "./plugins/bloom.plugin.js";
import databasePlugin from "./plugins/database.plugin.js";

export interface BuildAppOptions {
  env: AppEnv;
  dbClient?: DatabaseClient;
  redisClient?: RedisClient;
  googleVerifier?: GoogleTokenVerifier;
  skipInit?: boolean;
}

/** Construct and configure the Fastify application instance. */
export async function buildApp(opts: BuildAppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.env.NODE_ENV !== "test" });

  await app.register(fastifyCors, {
    origin: opts.env.FRONTEND_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  });
  await app.register(fastifyCookie);
  await app.register(fastifyRateLimit, { global: false });
  await app.register(databasePlugin, { env: opts.env, dbClient: opts.dbClient, skipSchemaInit: opts.skipInit });
  await app.register(bloomPlugin, { env: opts.env, redisClient: opts.redisClient, skipWarmup: opts.skipInit });
  await app.register(authPlugin, { env: opts.env });

  app.get("/", async () => ({ status: "ok", service: "fastify-backend", message: "your fastify backend is live" }));
  app.get("/api/v1/health", async () => {
    const [neonOk, redisOk] = await Promise.all([pingDatabase(app.db), pingRedis(app.redis)]);
    return { status: neonOk && redisOk ? "ok" : "degraded", neon: neonOk ? "ok" : "error", redis: redisOk ? "ok" : "error", bloomMode: app.bloomMode };
  });

  app.setErrorHandler((err: Error & { statusCode?: number; code?: string; expose?: boolean }, _req, reply) => {
    const statusCode = err.statusCode ?? 500;
    const message = statusCode >= 500 && !err.expose ? "Internal server error" : err.message;
    reply.code(statusCode).send({ error: err.code ?? "ERROR", message });
  });

  const mcpService = createMcpService(app.db, opts.env, app.log);
  app.addHook("onClose", async () => { mcpService.closePool(); });
  await app.register(authRoutes, { prefix: "/api/v1/auth", env: opts.env, googleVerifier: opts.googleVerifier });
  await app.register(mcpRoutes, { prefix: "/api/v1/mcp", env: opts.env, mcpService });
  await app.register(mcpRoutes, { prefix: "/api/mcp", env: opts.env, mcpService });
  await app.register(chatRoutes, { prefix: "/api/v1/chat", env: opts.env, mcpService });

  return app;
}
