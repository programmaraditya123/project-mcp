import crypto from "node:crypto";
import fastifyCors from "@fastify/cors";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import neondbPlugin, { type NeonPluginOptions } from "./plugins/neondb.js";
import redisPlugin, { type RedisPluginOptions } from "./plugins/redis.js";
import bloomPlugin, { type BloomPluginOptions } from "./plugins/bloom.js";
import jwtPlugin, { type JwtPluginOptions } from "./plugins/jwt.js";
import { authRoutes, type AuthRoutesOptions } from "./modules/auth/auth.routes.js";
import { chatRoutes, type ChatRoutesOptions } from "./modules/chat/chat.routes.js";
import { voiceRoutes, type VoiceRoutesOptions } from "./modules/voice/voice.routes.js";

export interface HealthPayload {
  status: "ok"; service: "fastify-backend"; environment: string; message: string; requestId: string;
}

export interface BuildAppOptions {
  environment?: string; frontendOrigin?: string; enableLogger?: boolean;
  neondb?: NeonPluginOptions; redis?: RedisPluginOptions; bloom?: BloomPluginOptions;
  jwt?: JwtPluginOptions; auth?: AuthRoutesOptions; chat?: ChatRoutesOptions; voice?: VoiceRoutesOptions;
}

const LIVE_MESSAGE = "your fastify backend is live";
const createHealthPayload = (request: FastifyRequest, environment: string): HealthPayload => ({
  status: "ok", service: "fastify-backend", environment, message: LIVE_MESSAGE, requestId: String(request.id),
});

function resolveFrontendOrigin(environment: string, explicit?: string): string | undefined {
  if (explicit) return explicit;
  return (environment === "production" ? process.env.FRONTEND_ORIGIN2 : process.env.FRONTEND_ORIGIN1) ?? process.env.FRONTEND_ORIGIN;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const environment = options.environment ?? process.env.NODE_ENV ?? "development";
  const frontendOrigin = resolveFrontendOrigin(environment, options.frontendOrigin);
  const app = Fastify({
    logger: options.enableLogger ?? environment !== "test",
    genReqId: (req) => {
      const header = req.headers["x-request-id"];
      return typeof header === "string" && header.length > 0 ? header : crypto.randomUUID();
    },
  });

  await app.register(fastifyCors, {
    origin: frontendOrigin === "*" ? true : frontendOrigin ?? true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-request-id", "x-guest-session"],
  });
  await app.register(neondbPlugin, { ...(options.neondb ?? {}), autoInitSchema: options.neondb?.autoInitSchema ?? environment !== "test" });
  await app.register(redisPlugin, options.redis ?? {});
  await app.register(bloomPlugin, options.bloom ?? {});
  await app.register(jwtPlugin, options.jwt ?? {});
  await app.register(authRoutes, { ...(options.auth ?? {}), prefix: "/api/v1/auth" });
  await app.register(chatRoutes, { ...(options.chat ?? {}), prefix: "/api/v1/chat" });
  await app.register(voiceRoutes, { ...(options.voice ?? {}), prefix: "/api/v1/voice" });

  app.addHook("onSend", async (request, reply, payload) => {
    reply.header("x-request-id", String(request.id));
    return payload;
  });

  app.get("/", async (request) => createHealthPayload(request, environment));
  app.get("/health", async (request) => createHealthPayload(request, environment));
  app.get("/api/v1/health", async (request) => createHealthPayload(request, environment));

  app.setErrorHandler((err: Error & { statusCode?: number; code?: string }, request, reply) => {
    const statusCode = err.statusCode ?? 500;
    const message = statusCode >= 500 && statusCode !== 502 && statusCode !== 503 ? "Internal server error" : err.message;
    reply.code(statusCode).send({ error: err.code ?? "INTERNAL_ERROR", message, requestId: String(request.id) });
  });
  return app;
}
