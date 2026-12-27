import crypto from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { createDefaultAuthProviders } from "../auth/auth.providers.js";
import { createAuthService } from "../auth/auth.service.js";
import { createUserRepository } from "../auth/auth.user.repo.js";
import { createUsernameHelper } from "../auth/auth.username.js";
import { createFastApiClient } from "../proxy/fastapi.client.js";

export interface VoiceRoutesOptions { fastApiBaseUrl?: string; internalSecret?: string; }
interface VoiceVerifyPayload { verified?: boolean; transcript?: string; passphrase_score?: number; speaker_score?: number; provider?: string; message?: string; }

const VOICE_COOKIE = "mcp_voice_profile";
const VOICE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;
const extractMeta = (request: FastifyRequest) => ({
  userAgent: typeof request.headers["user-agent"] === "string" ? request.headers["user-agent"] : null,
  ipAddress: request.ip ?? null,
});

/** Voice auth routes keeping returning users on the same user ID across logins. */
export async function voiceRoutes(app: FastifyInstance, options: VoiceRoutesOptions = {}): Promise<void> {
  const client = createFastApiClient({ baseUrl: options.fastApiBaseUrl, internalSecret: options.internalSecret });

  app.get("/providers", async (request, reply) => {
    const res = await client.request({ method: "GET", path: "/internal/v1/voice/providers", requestId: String(request.id) });
    return reply.code(res.status).send(res.data);
  });

  app.post("/challenge", async (request, reply) => {
    const res = await client.request({ method: "POST", path: "/internal/v1/voice/challenge", requestId: String(request.id) });
    return reply.code(res.status).send(res.data);
  });

  app.post("/enroll", { preHandler: [app.authenticate] }, async (request, reply) => {
    const body = (request.body ?? {}) as Record<string, unknown>;
    const res = await client.request<{ enrolled?: boolean; voice_profile_id?: string }>({
      method: "POST", path: "/internal/v1/voice/enroll", requestId: String(request.id), body: { ...body, user_id: request.authUser?.sub },
    });
    if (res.status === 200 && res.data?.enrolled && res.data?.voice_profile_id && app.neondb.isConfigured) {
      await app.neondb.query("UPDATE public.users SET voice_enabled = TRUE, voice_profile_id = $2, voice_enrolled_at = NOW(), updated_at = NOW() WHERE id = $1", [request.authUser?.sub, res.data.voice_profile_id]).catch((err) => app.log.warn({ err }, "Could not persist voice enrollment flag"));
    }
    return reply.code(res.status).send(res.data);
  });

  app.post("/verify", async (request, reply) => {
    const body = (request.body ?? {}) as { user_id?: string; username?: string; challenge_phrase?: string; audio_base64?: string; mime_type?: string };
    const res = await client.request<VoiceVerifyPayload>({ method: "POST", path: "/internal/v1/voice/verify", requestId: String(request.id), body });
    if (res.status !== 200 || !res.data?.verified || !app.neondb.isConfigured) return reply.code(res.status).send(res.data);

    const userRepo = createUserRepository(app.neondb);
    const usernames = createUsernameHelper(app.bloom, userRepo);
    const authService = createAuthService({ neondb: app.neondb, bloom: app.bloom, authTokens: app.authTokens, providers: createDefaultAuthProviders() });
    const rawName = (body.username ?? body.user_id ?? "").trim().toLowerCase();
    const preferred = rawName && rawName !== "guest" ? rawName : undefined;
    const cookieProfileId = request.cookies?.[VOICE_COOKIE];

    let user = preferred ? await userRepo.findByUsername(preferred) : null;
    if (!user && cookieProfileId) user = await userRepo.findByVoiceProfileId(cookieProfileId);
    if (!user) {
      const profileId = cookieProfileId || `vp-${crypto.randomUUID().slice(0, 12)}`;
      const username = await usernames.resolveUniqueUsername(preferred, `voice_${crypto.randomBytes(3).toString("hex")}`);
      user = await userRepo.createVoiceUser({ username, voiceProfileId: profileId });
      await app.bloom.add(user.username);
    }

    const secure = process.env.REFRESH_COOKIE_SECURE === "true" || process.env.NODE_ENV === "production";
    if (user.voiceProfileId) {
      reply.setCookie(VOICE_COOKIE, user.voiceProfileId, { httpOnly: true, sameSite: "lax", secure, path: "/api/v1/voice", maxAge: VOICE_COOKIE_MAX_AGE });
    }
    const session = await authService.issueSessionForUser(user, "voice", extractMeta(request));
    app.authTokens.setRefreshCookie(reply, session.refreshToken);
    return reply.code(200).send({ ...res.data, ...session.response });
  });
}
