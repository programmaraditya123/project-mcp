import type { DatabaseClient } from "../../config/db.js";
import type { RedisClient } from "../../config/redis.js";
import type { LogService } from "../logs/log.service.js";
import { addUsernameToBloom, mightExistUsername, type BloomMode } from "./auth.bloom.js";
import {
  findUserById,
  setUsernameForUser,
  upsertGoogleUser,
  usernameExistsInDb,
} from "./auth.repository.js";
import { normalizeUsername, USERNAME_REGEX } from "./auth.schema.js";
import { toPublicUser, type AuthSessionResult, type PublicUser, type UsernameCheckResult } from "./auth.types.js";
import type { GoogleTokenVerifier } from "./google.verifier.js";
import type { TokenService } from "./token.service.js";

export interface AuthServiceDeps {
  db: DatabaseClient;
  redis: RedisClient;
  bloomMode: BloomMode;
  verifyGoogle: GoogleTokenVerifier;
  tokenService: TokenService;
  logService: LogService;
}

/** Build core Google-only authentication and Bloom username service. */
export function createAuthService(deps: AuthServiceDeps) {
  const { db, redis, bloomMode, verifyGoogle, tokenService, logService } = deps;

  const loginWithGoogle = async (credential: string, requestId: string, ip?: string): Promise<AuthSessionResult> => {
    const claims = await verifyGoogle(credential);
    const user = await upsertGoogleUser(db, claims);
    const session = await tokenService.issueSession(user);
    await logService.emitAuthEvent({
      action: "GOOGLE_LOGIN", status: "ok", requestId, userId: user.id, username: user.username ?? undefined, ipAddress: ip,
    });
    return session;
  };

  const checkUsername = async (raw: string, requestId: string): Promise<UsernameCheckResult> => {
    const username = normalizeUsername(raw);
    if (!USERNAME_REGEX.test(username)) return { username, available: false, source: "invalid" };
    const bloomHit = await mightExistUsername(redis, username, bloomMode);
    if (!bloomHit) {
      await logService.emitAuthEvent({ action: "BLOOM_CHECK", status: "ok", requestId, username, bloomHit: false });
      return { username, available: true, source: "bloom" };
    }
    const existsInDb = await usernameExistsInDb(db, username);
    await logService.emitAuthEvent({ action: "BLOOM_CHECK", status: "ok", requestId, username, bloomHit: true });
    return { username, available: !existsInDb, source: "db" };
  };

  const claimUsername = async (userId: string, raw: string, requestId: string): Promise<PublicUser> => {
    const username = normalizeUsername(raw);
    const taken = (await mightExistUsername(redis, username, bloomMode)) ? await usernameExistsInDb(db, username) : false;
    if (taken) throw Object.assign(new Error("Username is already taken"), { statusCode: 409 });
    const updated = await setUsernameForUser(db, userId, username);
    if (!updated) throw Object.assign(new Error("User not found"), { statusCode: 404 });
    await addUsernameToBloom(redis, username, bloomMode);
    await logService.emitAuthEvent({ action: "USERNAME_SET", status: "ok", requestId, userId, username });
    return toPublicUser(updated);
  };

  const getProfile = async (userId: string): Promise<PublicUser> => {
    const user = await findUserById(db, userId);
    if (!user) throw Object.assign(new Error("User not found"), { statusCode: 404 });
    return toPublicUser(user);
  };

  return { loginWithGoogle, checkUsername, claimUsername, getProfile };
}
