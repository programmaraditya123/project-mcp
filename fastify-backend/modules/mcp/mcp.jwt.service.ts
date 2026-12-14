import { decodeJwt, importPKCS8, SignJWT } from "jose";
import type { JwtSigningConfig } from "./mcp.types.js";

const ALLOWED_ALGS = new Set<JwtSigningConfig["algorithm"]>(["HS256", "RS256", "ES256"]);

interface CachedToken {
  token: string;
  expiresAtMs: number;
}

/** Inspect a user-provided JWT Bearer token and throw TOKEN_EXPIRED if past exp. */
export function checkBearerJwtExpiry(token: string): void {
  try {
    const claims = decodeJwt(token);
    if (typeof claims.exp === "number" && claims.exp * 1000 <= Date.now()) {
      throw Object.assign(new Error("Configured JWT access token has expired"), {
        statusCode: 401,
        code: "TOKEN_EXPIRED",
      });
    }
  } catch (err) {
    if ((err as { code?: string }).code === "TOKEN_EXPIRED") throw err;
    throw Object.assign(new Error("Configured JWT token is malformed"), {
      statusCode: 400,
      code: "INVALID_JWT",
    });
  }
}

/** Generate, sign, and short-cache backend JWTs (HS256/RS256/ES256; never 'none'). */
export function createJwtSignerService() {
  const cache = new Map<string, CachedToken>();

  const signConnectionJwt = async (connectionId: string, cfg: JwtSigningConfig): Promise<string> => {
    if (!ALLOWED_ALGS.has(cfg.algorithm)) {
      throw Object.assign(new Error("Unsupported or insecure JWT signing algorithm"), { statusCode: 400, code: "INVALID_JWT" });
    }
    const existing = cache.get(connectionId);
    if (existing && existing.expiresAtMs - 30_000 > Date.now()) {
      return existing.token;
    }
    const ttl = Math.max(30, Math.min(86_400, cfg.expiresInSeconds || 300));
    const expiresAtMs = Date.now() + ttl * 1000;
    const key = cfg.algorithm === "HS256"
      ? new TextEncoder().encode(cfg.secretOrPrivateKey)
      : await importPKCS8(cfg.secretOrPrivateKey, cfg.algorithm);

    const payload = { ...(cfg.additionalClaims ?? {}) };
    const builder = new SignJWT(payload)
      .setProtectedHeader({ alg: cfg.algorithm, ...(cfg.keyId ? { kid: cfg.keyId } : {}) })
      .setIssuer(cfg.issuer)
      .setSubject(cfg.subject)
      .setAudience(cfg.audience)
      .setIssuedAt()
      .setExpirationTime(Math.floor(expiresAtMs / 1000));

    const token = await builder.sign(key);
    cache.set(connectionId, { token, expiresAtMs });
    return token;
  };

  return {
    signConnectionJwt,
    invalidateSignedJwt: (connectionId: string) => cache.delete(connectionId),
  };
}
