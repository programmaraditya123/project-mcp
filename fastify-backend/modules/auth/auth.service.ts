import crypto from "node:crypto";
import { REFRESH_TOKEN_TTL_SECONDS, type AuthTokenManager } from "../../plugins/jwt.js";
import type { BloomService } from "../../plugins/bloom.js";
import type { NeonDbClient } from "../../plugins/neondb.js";
import { maskPhoneNumber, type AuthProviderClients } from "./auth.providers.js";
import { normalizePhoneForCountry } from "./auth.schema.js";
import { createSessionRepository } from "./auth.session.repo.js";
import { createUserRepository } from "./auth.user.repo.js";
import { createUsernameHelper } from "./auth.username.js";
import type { AuthMethod, AuthSessionResponse, AuthUser, PhoneSendResponse, SessionRequestMeta, SupportedPhoneCountry } from "./auth.types.js";

export interface AuthServiceDeps { neondb: NeonDbClient; bloom: BloomService; authTokens: AuthTokenManager; providers: AuthProviderClients; }
export interface AuthServiceResult { response: AuthSessionResponse; refreshToken: string; }

const authErr = (msg: string, statusCode: number, code: string) => Object.assign(new Error(msg), { statusCode, code });
const buildExpiresAt = () => new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);
const toResult = (tokens: ReturnType<AuthTokenManager["issueTokenPair"]>, user: AuthUser): AuthServiceResult => ({
  refreshToken: tokens.refreshToken,
  response: { accessToken: tokens.accessToken, expiresIn: tokens.expiresIn, refreshAfter: tokens.refreshAfter, refreshedAt: new Date().toISOString(), user },
});

export function createAuthService(deps: AuthServiceDeps) {
  const userRepo = createUserRepository(deps.neondb);
  const sessionRepo = createSessionRepository(deps.neondb);
  const usernames = createUsernameHelper(deps.bloom, userRepo);

  async function issueSessionForUser(user: AuthUser, method: AuthMethod, meta: SessionRequestMeta): Promise<AuthServiceResult> {
    const sessionId = crypto.randomUUID();
    const tokens = deps.authTokens.issueTokenPair(user, method, sessionId);
    await sessionRepo.create({ id: sessionId, userId: user.id, refreshTokenHash: deps.authTokens.hashToken(tokens.refreshToken), authMethod: method, expiresAt: buildExpiresAt(), meta });
    return toResult(tokens, user);
  }

  return {
    issueSessionForUser,
    checkUsername: (username: string) => usernames.checkAvailability(username),
    async loginWithGoogle(input: { idToken: string; username?: string }, meta: SessionRequestMeta) {
      const profile = await deps.providers.verifyGoogleIdToken(input.idToken);
      let user = await userRepo.findByGoogleSub(profile.sub);
      if (!user) { const byEmail = await userRepo.findByEmail(profile.email); if (byEmail) user = (await userRepo.linkGoogleSub(byEmail.id, profile.sub)) ?? byEmail; }
      if (!user) {
        const username = await usernames.resolveUniqueUsername(input.username, profile.email.split("@")[0] ?? profile.name ?? "googleuser");
        user = await userRepo.createGoogleUser({ username, email: profile.email, googleSub: profile.sub, displayName: profile.name, avatarUrl: profile.picture });
        await deps.bloom.add(user.username);
      }
      return issueSessionForUser(user, "google", meta);
    },
    async sendPhoneCode(input: { country: SupportedPhoneCountry; phoneNumber: string }): Promise<PhoneSendResponse> {
      const e164 = normalizePhoneForCountry(input.country, input.phoneNumber);
      const sent = await deps.providers.sendTelegramOtp(e164);
      return { requestId: sent.requestId, maskedPhone: maskPhoneNumber(e164), country: input.country, expiresInSeconds: sent.expiresInSeconds };
    },
    async loginWithPhone(input: { requestId: string; code: string; country: SupportedPhoneCountry; phoneNumber: string; username?: string }, meta: SessionRequestMeta) {
      const e164 = normalizePhoneForCountry(input.country, input.phoneNumber);
      if (!(await deps.providers.verifyTelegramOtp(input.requestId, input.code))) throw authErr("Invalid or expired verification code", 401, "INVALID_OTP");
      let user = await userRepo.findByPhone(e164);
      if (!user) {
        const username = await usernames.resolveUniqueUsername(input.username, `${input.country.toLowerCase()}_${e164.slice(-6)}`);
        user = await userRepo.createPhoneUser({ username, phoneNumber: e164, country: input.country });
        await deps.bloom.add(user.username);
      }
      return issueSessionForUser(user, "phone", meta);
    },
    async refreshSession(refreshToken: string | undefined) {
      if (!refreshToken) throw authErr("Missing refresh token", 401, "MISSING_REFRESH_TOKEN");
      let payload;
      try { payload = deps.authTokens.verifyRefreshToken(refreshToken); } catch { throw authErr("Invalid or expired refresh token", 401, "INVALID_REFRESH_TOKEN"); }
      const session = await sessionRepo.findActiveByHash(deps.authTokens.hashToken(refreshToken));
      const user = session ? await userRepo.findById(session.userId) : null;
      if (!session || !user) throw authErr("Session expired or revoked", 401, "SESSION_REVOKED");
      const tokens = deps.authTokens.issueTokenPair(user, payload.method, session.id);
      await sessionRepo.rotateTokenHash(session.id, deps.authTokens.hashToken(tokens.refreshToken), buildExpiresAt());
      return toResult(tokens, user);
    },
    logout: async (refreshToken: string | undefined) => { if (refreshToken) await sessionRepo.revokeByHash(deps.authTokens.hashToken(refreshToken)); },
    getUserById: async (userId: string) => (await userRepo.findById(userId)) ?? Promise.reject(authErr("User not found", 404, "USER_NOT_FOUND")),
  };
}
