import type { NeonDbClient } from "../../plugins/neondb.js";
import type { AuthMethod, SessionRequestMeta } from "./auth.types.js";

export interface SessionRecord {
  id: string;
  userId: string;
  authMethod: AuthMethod;
  expiresAt: string;
  revokedAt: string | null;
}

interface DbSessionRow {
  id: string;
  user_id: string;
  auth_method: AuthMethod;
  expires_at: string | Date;
  revoked_at: string | Date | null;
}

const toIso = (val: string | Date | null): string | null =>
  val === null ? null : val instanceof Date ? val.toISOString() : val;

export function createSessionRepository(neondb: NeonDbClient) {
  return {
    async create(input: {
      id: string;
      userId: string;
      refreshTokenHash: string;
      authMethod: AuthMethod;
      expiresAt: Date;
      meta: SessionRequestMeta;
    }): Promise<void> {
      await neondb.query(
        `INSERT INTO public.sessions (id, user_id, refresh_token_hash, auth_method, user_agent, ip_address, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          input.id,
          input.userId,
          input.refreshTokenHash,
          input.authMethod,
          input.meta.userAgent,
          input.meta.ipAddress,
          input.expiresAt.toISOString(),
        ],
      );
    },
    async findActiveByHash(hash: string): Promise<SessionRecord | null> {
      const rows = await neondb.query<DbSessionRow>(
        `SELECT id, user_id, auth_method, expires_at, revoked_at
         FROM public.sessions
         WHERE refresh_token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()
         LIMIT 1`,
        [hash],
      );
      if (!rows[0]) return null;
      return {
        id: rows[0].id,
        userId: rows[0].user_id,
        authMethod: rows[0].auth_method,
        expiresAt: toIso(rows[0].expires_at) ?? new Date().toISOString(),
        revokedAt: toIso(rows[0].revoked_at),
      };
    },
    async rotateTokenHash(sessionId: string, newHash: string, expiresAt: Date): Promise<void> {
      await neondb.query(
        `UPDATE public.sessions
         SET refresh_token_hash = $2, expires_at = $3, last_refreshed_at = NOW()
         WHERE id = $1 AND revoked_at IS NULL`,
        [sessionId, newHash, expiresAt.toISOString()],
      );
    },
    async revokeByHash(hash: string): Promise<void> {
      await neondb.query(
        `UPDATE public.sessions SET revoked_at = NOW() WHERE refresh_token_hash = $1 AND revoked_at IS NULL`,
        [hash],
      );
    },
  };
}
