import fastifyJwt from "@fastify/jwt";
import type { FastifyInstance, FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import type { AppEnv } from "../config/env.js";
import type { AuthJwtPayload } from "../modules/auth/auth.types.js";

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: AuthJwtPayload;
    user: AuthJwtPayload;
  }
}

export interface AuthPluginOptions {
  env: Pick<AppEnv, "JWT_ACCESS_SECRET">;
}

/** Register @fastify/jwt and attach fastify.authenticate preHandler hook. */
const authPlugin: FastifyPluginAsync<AuthPluginOptions> = async (
  fastify: FastifyInstance,
  opts: AuthPluginOptions
) => {
  await fastify.register(fastifyJwt, {
    secret: opts.env.JWT_ACCESS_SECRET,
  });

  fastify.decorate(
    "authenticate",
    async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
      try {
        await request.jwtVerify();
      } catch {
        reply.code(401).send({
          error: "UNAUTHORIZED",
          message: "Valid access token is required",
        });
      }
    }
  );
};

(authPlugin as FastifyPluginAsync<AuthPluginOptions> & Record<symbol, boolean>)[
  Symbol.for("skip-override")
] = true;

export default authPlugin;
