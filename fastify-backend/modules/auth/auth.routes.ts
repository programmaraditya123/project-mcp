import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import type { AppEnv } from "../../config/env.js";
import { createLogService } from "../logs/log.service.js";
import { createAuthController } from "./auth.controller.js";
import { createAuthService } from "./auth.service.js";
import { createGoogleTokenVerifier, type GoogleTokenVerifier } from "./google.verifier.js";
import { createTokenService } from "./token.service.js";

export interface AuthRoutesOptions {
  env: AppEnv;
  googleVerifier?: GoogleTokenVerifier;
}

/** Register Google-only auth, RedisBloom username check, and session endpoints. */
export const authRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: AuthRoutesOptions
) => {
  const verifyGoogle =
    opts.googleVerifier ?? createGoogleTokenVerifier(opts.env.GOOGLE_CLIENT_ID);
  const tokenService = createTokenService(fastify, fastify.db);
  const logService = createLogService(opts.env, fastify.log);

  const authService = createAuthService({
    db: fastify.db,
    redis: fastify.redis,
    bloomMode: fastify.bloomMode,
    verifyGoogle,
    tokenService,
    logService,
  });

  const controller = createAuthController(authService, tokenService, opts.env);

  fastify.post(
    "/google",
    { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } },
    controller.googleLogin
  );
  fastify.get(
    "/check-username",
    { config: { rateLimit: { max: 60, timeWindow: "1 minute" } } },
    controller.checkUsername
  );
  fastify.post(
    "/username",
    { preHandler: [fastify.authenticate] },
    controller.setUsername
  );
  fastify.post("/refresh", controller.refresh);
  fastify.post("/logout", controller.logout);
  fastify.get("/me", { preHandler: [fastify.authenticate] }, controller.me);
};
