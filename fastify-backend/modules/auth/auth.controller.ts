import type { FastifyReply, FastifyRequest } from "fastify";
import type { AppEnv } from "../../config/env.js";
import { getRefreshCookieOptions, REFRESH_COOKIE_NAME } from "../../config/storage.js";
import {
  googleAuthSchema,
  parseWithSchema,
  setUsernameSchema,
  usernameQuerySchema,
} from "./auth.schema.js";
import type { createAuthService } from "./auth.service.js";
import type { TokenService } from "./token.service.js";

export type AuthService = ReturnType<typeof createAuthService>;

/** Build Fastify route handlers for Google auth, Bloom username check, and sessions. */
export function createAuthController(
  authService: AuthService,
  tokenService: TokenService,
  env: Pick<AppEnv, "NODE_ENV">
) {
  const cookieOpts = getRefreshCookieOptions(env);

  const googleLogin = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseWithSchema(googleAuthSchema, req.body);
    const session = await authService.loginWithGoogle(body.credential, req.id, req.ip);
    reply.setCookie(REFRESH_COOKIE_NAME, session.refreshToken, cookieOpts);
    return reply.code(200).send({
      user: session.user,
      accessToken: session.accessToken,
      needsUsername: session.needsUsername,
    });
  };

  const checkUsername = async (req: FastifyRequest, reply: FastifyReply) => {
    const query = parseWithSchema(usernameQuerySchema, req.query);
    const result = await authService.checkUsername(query.username, req.id);
    return reply.code(200).send(result);
  };

  const setUsername = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseWithSchema(setUsernameSchema, req.body);
    const user = await authService.claimUsername(req.user.sub, body.username, req.id);
    return reply.code(200).send({ user });
  };

  const refresh = async (req: FastifyRequest, reply: FastifyReply) => {
    const rawToken = req.cookies[REFRESH_COOKIE_NAME];
    if (!rawToken) {
      return reply.code(401).send({ error: "UNAUTHORIZED", message: "Missing refresh cookie" });
    }
    const session = await tokenService.rotateSession(rawToken);
    reply.setCookie(REFRESH_COOKIE_NAME, session.refreshToken, cookieOpts);
    return reply.code(200).send({
      user: session.user,
      accessToken: session.accessToken,
      needsUsername: session.needsUsername,
    });
  };

  const logout = async (req: FastifyRequest, reply: FastifyReply) => {
    await tokenService.revokeSession(req.cookies[REFRESH_COOKIE_NAME]);
    reply.clearCookie(REFRESH_COOKIE_NAME, { path: cookieOpts.path });
    return reply.code(204).send();
  };

  const me = async (req: FastifyRequest, reply: FastifyReply) => {
    const user = await authService.getProfile(req.user.sub);
    return reply.code(200).send({ user });
  };

  return { googleLogin, checkUsername, setUsername, refresh, logout, me };
}
