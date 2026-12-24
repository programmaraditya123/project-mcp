import crypto from "node:crypto";
import fastifyCors from "@fastify/cors";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";

export interface HealthPayload {
  status: "ok";
  service: "fastify-backend";
  environment: string;
  message: string;
  requestId: string;
}

export interface BuildAppOptions {
  environment?: string;
  frontendOrigin?: string;
  enableLogger?: boolean;
}

const LIVE_MESSAGE = "your fastify backend is live";

/** Build a consistent JSON health response with correlation ID. */
function createHealthPayload(request: FastifyRequest, environment: string): HealthPayload {
  return {
    status: "ok",
    service: "fastify-backend",
    environment,
    message: LIVE_MESSAGE,
    requestId: String(request.id),
  };
}

/** Construct the minimal Fastify application exposing only health endpoints. */
export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const environment = options.environment ?? process.env.NODE_ENV ?? "development";
  const frontendOrigin = options.frontendOrigin ?? process.env.FRONTEND_ORIGIN ?? "*";
  const enableLogger = options.enableLogger ?? environment !== "test";

  const app = Fastify({
    logger: enableLogger,
    genReqId: (req) => {
      const header = req.headers["x-request-id"];
      return typeof header === "string" && header.length > 0 ? header : crypto.randomUUID();
    },
  });

  await app.register(fastifyCors, {
    origin: frontendOrigin === "*" ? true : frontendOrigin,
    methods: ["GET", "OPTIONS"],
  });

  app.addHook("onSend", async (request, reply, payload) => {
    reply.header("x-request-id", String(request.id));
    return payload;
  });

  app.get("/", async (request) => createHealthPayload(request, environment));
  app.get("/health", async (request) => createHealthPayload(request, environment));
  app.get("/api/v1/health", async (request) => createHealthPayload(request, environment));

  app.setErrorHandler((err: Error & { statusCode?: number; code?: string }, request, reply) => {
    const statusCode = err.statusCode ?? 500;
    const message = statusCode >= 500 ? "Internal server error" : err.message;
    reply.code(statusCode).send({
      error: err.code ?? "INTERNAL_ERROR",
      message,
      requestId: String(request.id),
    });
  });

  return app;
}
