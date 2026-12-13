import type { FastifyInstance } from "fastify";
import type { DatabaseClient } from "../../config/db.js";
import {
  ACCESS_TOKEN_TTL,
  generateOpaqueToken,
  getRefreshExpiresAt,
  hashToken,
} from "../../config/storage.js";
import { findUserById } from "./auth.repository.js";
import { toPublicUser, type AuthSessionResult, type UserRecord } from "./auth.types.js";
import {
  findActiveRefreshToken,
  revokeRefreshToken,
  storeRefreshToken,
} from "./token.repository.js";

export interface TokenService {
  issueSession: (user: UserRecord) => Promise<AuthSessionResult>;
  rotateSession: (rawRefreshToken: string) => Promise<AuthSessionResult>;
  revokeSession: (rawRefreshToken?: string) => Promise<void>;
}

/** Create token service managing JWT access tokens and rotating Neon refresh tokens. */
export function createTokenService(
  fastify: Pick<FastifyInstance, "jwt">,
  db: DatabaseClient
): TokenService {
  const issueSession = async (user: UserRecord): Promise<AuthSessionResult> => {
    const accessToken = fastify.jwt.sign(
      { sub: user.id, email: user.email, username: user.username },
      { expiresIn: ACCESS_TOKEN_TTL }
    );
    const refreshToken = generateOpaqueToken();
    await storeRefreshToken(db, user.id, hashToken(refreshToken), getRefreshExpiresAt());

    return {
      user: toPublicUser(user),
      accessToken,
      refreshToken,
      needsUsername: !user.username,
    };
  };

  const rotateSession = async (rawRefreshToken: string): Promise<AuthSessionResult> => {
    const tokenHash = hashToken(rawRefreshToken);
    const existing = await findActiveRefreshToken(db, tokenHash);
    if (!existing) {
      const err = new Error("Invalid or expired refresh token") as Error & { statusCode?: number };
      err.statusCode = 401;
      throw err;
    }

    await revokeRefreshToken(db, tokenHash);
    const user = await findUserById(db, existing.user_id);
    if (!user) {
      const err = new Error("User account not found") as Error & { statusCode?: number };
      err.statusCode = 401;
      throw err;
    }
    return issueSession(user);
  };

  const revokeSession = async (rawRefreshToken?: string): Promise<void> => {
    if (!rawRefreshToken) return;
    await revokeRefreshToken(db, hashToken(rawRefreshToken));
  };

  return { issueSession, rotateSession, revokeSession };
}
