import type { FastifyReply, FastifyRequest } from "fastify";
import type { AuthTokenManager } from "../../plugins/jwt.js";
import { REFRESH_COOKIE_NAME } from "../../plugins/jwt.js";
import {
  googleAuthSchema,
  phoneSendSchema,
  phoneVerifySchema,
  usernameCheckQuerySchema,
} from "./auth.schema.js";
import type { createAuthService } from "./auth.service.js";
import type { SessionRequestMeta } from "./auth.types.js";

type AuthService = ReturnType<typeof createAuthService>;

function extractMeta(request: FastifyRequest): SessionRequestMeta {
  const userAgent = request.headers["user-agent"];
  return {
    userAgent: typeof userAgent === "string" ? userAgent : null,
    ipAddress: request.ip ?? null,
  };
}

function sendValidationError(reply: FastifyReply, request: FastifyRequest, message: string) {
  return reply.code(400).send({ error: "VALIDATION_ERROR", message, requestId: String(request.id) });
}

export function createAuthController(authService: AuthService, authTokens: AuthTokenManager) {
  return {
    async checkUsername(request: FastifyRequest, reply: FastifyReply) {
      const parsed = usernameCheckQuerySchema.safeParse(request.query);
      if (!parsed.success) return sendValidationError(reply, request, parsed.error.issues[0]?.message ?? "Invalid username");
      return reply.code(200).send(await authService.checkUsername(parsed.data.username));
    },
    async googleAuth(request: FastifyRequest, reply: FastifyReply) {
      const parsed = googleAuthSchema.safeParse(request.body);
      if (!parsed.success) return sendValidationError(reply, request, parsed.error.issues[0]?.message ?? "Invalid request");
      const result = await authService.loginWithGoogle(parsed.data, extractMeta(request));
      authTokens.setRefreshCookie(reply, result.refreshToken);
      return reply.code(200).send(result.response);
    },
    async sendPhoneCode(request: FastifyRequest, reply: FastifyReply) {
      const parsed = phoneSendSchema.safeParse(request.body);
      if (!parsed.success) return sendValidationError(reply, request, parsed.error.issues[0]?.message ?? "Invalid phone number");
      return reply.code(200).send(await authService.sendPhoneCode(parsed.data));
    },
    async verifyPhoneCode(request: FastifyRequest, reply: FastifyReply) {
      const parsed = phoneVerifySchema.safeParse(request.body);
      if (!parsed.success) return sendValidationError(reply, request, parsed.error.issues[0]?.message ?? "Invalid verification payload");
      const result = await authService.loginWithPhone(parsed.data, extractMeta(request));
      authTokens.setRefreshCookie(reply, result.refreshToken);
      return reply.code(200).send(result.response);
    },
    async refresh(request: FastifyRequest, reply: FastifyReply) {
      const token = request.cookies?.[REFRESH_COOKIE_NAME];
      const result = await authService.refreshSession(token);
      authTokens.setRefreshCookie(reply, result.refreshToken);
      return reply.code(200).send(result.response);
    },
    async logout(request: FastifyRequest, reply: FastifyReply) {
      await authService.logout(request.cookies?.[REFRESH_COOKIE_NAME]);
      authTokens.clearRefreshCookie(reply);
      return reply.code(200).send({ ok: true });
    },
    async me(request: FastifyRequest, reply: FastifyReply) {
      const userId = request.authUser?.sub;
      if (!userId) return reply.code(401).send({ error: "UNAUTHORIZED", message: "Missing user context", requestId: String(request.id) });
      return reply.code(200).send({ user: await authService.getUserById(userId) });
    },
    async voiceStatus(_request: FastifyRequest, reply: FastifyReply) {
      return reply.code(501).send({
        error: "VOICE_AUTH_NOT_IMPLEMENTED",
        message: "Voice authentication schema is integrated and ready for future implementation.",
        supported: false,
      });
    },
  };
}
