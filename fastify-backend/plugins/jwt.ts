import crypto from "node:crypto";
import fastifyCookie from "@fastify/cookie";
import fastifyJwt, { type JWT } from "@fastify/jwt";
import fp from "fastify-plugin";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { AuthMethod, IssuedTokenPair, TokenPayload } from "../modules/auth/auth.types.js";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_INTERVAL_SECONDS = 5 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
export const REFRESH_COOKIE_NAME = "mcp_refresh_token";

export interface AuthTokenManager {
  issueTokenPair(user: { id: string; username: string }, method: AuthMethod, sessionId: string): IssuedTokenPair;
  verifyAccessToken(token: string): TokenPayload;
  verifyRefreshToken(token: string): TokenPayload;
  hashToken(token: string): string;
  setRefreshCookie(reply: FastifyReply, refreshToken: string): void;
  clearRefreshCookie(reply: FastifyReply): void;
}

export interface JwtPluginOptions {
  accessSecret?: string;
  refreshSecret?: string;
  cookieSecure?: boolean;
}

declare module "fastify" {
  interface FastifyInstance { authTokens: AuthTokenManager; authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>; }
  interface FastifyRequest { authUser?: TokenPayload; }
}
declare module "@fastify/jwt" { interface JWT { refresh: JWT; } }

async function jwtPlugin(app: FastifyInstance, options: JwtPluginOptions = {}): Promise<void> {
  const isProd = process.env.NODE_ENV === "production";
  const accessSecret = options.accessSecret ?? process.env.JWT_ACCESS_SECRET ?? (isProd ? "" : "dev-access-secret-change-in-production-32chars");
  const refreshSecret = options.refreshSecret ?? process.env.JWT_REFRESH_SECRET ?? (isProd ? "" : "dev-refresh-secret-change-in-production-32chars");
  if (!accessSecret || !refreshSecret) throw new Error("JWT secrets are required in production");
  const cookieSecure = options.cookieSecure ?? (process.env.REFRESH_COOKIE_SECURE === "true" || isProd);

  await app.register(fastifyCookie);
  await app.register(fastifyJwt, { secret: accessSecret });
  await app.register(fastifyJwt, { secret: refreshSecret, namespace: "refresh" });

  const cookieOpts = { httpOnly: true, secure: cookieSecure, sameSite: "lax" as const, path: "/api/v1/auth" };
  const authTokens: AuthTokenManager = {
    issueTokenPair(user, method, sessionId): IssuedTokenPair {
      const base = { sub: user.id, username: user.username, method, sid: sessionId };
      const accessToken = app.jwt.sign({ ...base, type: "access" }, { expiresIn: ACCESS_TOKEN_TTL_SECONDS });
      const refreshToken = app.jwt.refresh.sign({ ...base, type: "refresh" }, { expiresIn: REFRESH_TOKEN_TTL_SECONDS });
      return { accessToken, refreshToken, expiresIn: ACCESS_TOKEN_TTL_SECONDS, refreshAfter: REFRESH_INTERVAL_SECONDS };
    },
    verifyAccessToken: (token) => {
      const payload = app.jwt.verify<TokenPayload>(token);
      if (payload.type !== "access") throw new Error("Invalid token type");
      return payload;
    },
    verifyRefreshToken: (token) => {
      const payload = (app.jwt as JWT).refresh.verify<TokenPayload>(token);
      if (payload.type !== "refresh") throw new Error("Invalid refresh token type");
      return payload;
    },
    hashToken: (token) => crypto.createHash("sha256").update(token).digest("hex"),
    setRefreshCookie: (reply, token) => reply.setCookie(REFRESH_COOKIE_NAME, token, { ...cookieOpts, maxAge: REFRESH_TOKEN_TTL_SECONDS }),
    clearRefreshCookie: (reply) => reply.clearCookie(REFRESH_COOKIE_NAME, cookieOpts),
  };
  app.decorate("authTokens", authTokens);
  app.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) return reply.code(401).send({ error: "UNAUTHORIZED", message: "Missing bearer token", requestId: String(request.id) });
    try { request.authUser = authTokens.verifyAccessToken(header.slice(7)); } catch { return reply.code(401).send({ error: "INVALID_TOKEN", message: "Access token expired or invalid", requestId: String(request.id) }); }
  });
}

export default fp(jwtPlugin, { name: "jwt-plugin" });
