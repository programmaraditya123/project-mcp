import crypto from "node:crypto";
import type { AppEnv } from "../../config/env.js";

const ALGO = "aes-256-gcm";

export interface CredentialCrypto {
  activeVersion: string;
  encryptJson: (value: unknown) => { ciphertext: string; version: string };
  decryptJson: <T>(ciphertext: string | null, fallbackVersion?: string) => T | null;
  encryptText: (plain: string) => { ciphertext: string; version: string };
  decryptText: (ciphertext: string | null, fallbackVersion?: string) => string | null;
}

const deriveAesKey = (rawSecret: string) => crypto.createHash("sha256").update(rawSecret).digest();

function buildKeyRing(env: Pick<AppEnv, "JWT_ACCESS_SECRET" | "MCP_ENCRYPTION_SECRET" | "MCP_ENCRYPTION_KEYS_JSON">) {
  const keys: Record<string, Buffer> = {};
  if (env.MCP_ENCRYPTION_KEYS_JSON) {
    const parsed = JSON.parse(env.MCP_ENCRYPTION_KEYS_JSON) as Record<string, string>;
    for (const [ver, sec] of Object.entries(parsed)) {
      if (sec) keys[ver] = deriveAesKey(sec);
    }
  }
  const primary = env.MCP_ENCRYPTION_SECRET || env.JWT_ACCESS_SECRET;
  const activeVersion = Object.keys(keys)[0] || "v1";
  if (!keys[activeVersion]) keys[activeVersion] = deriveAesKey(primary);
  keys.v1 = keys.v1 ?? deriveAesKey(primary);
  return { activeVersion, keys };
}

/** Build versioned AES-256-GCM credential encryptor supporting key rotation. */
export function createCredentialCrypto(
  env: Pick<AppEnv, "JWT_ACCESS_SECRET" | "MCP_ENCRYPTION_SECRET" | "MCP_ENCRYPTION_KEYS_JSON">
): CredentialCrypto {
  const { activeVersion, keys } = buildKeyRing(env);

  const encryptText = (plain: string) => {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGO, keys[activeVersion], iv);
    const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return {
      version: activeVersion,
      ciphertext: `${activeVersion}:${iv.toString("base64url")}.${tag.toString("base64url")}.${enc.toString("base64url")}`,
    };
  };

  const decryptText = (ciphertext: string | null, fallbackVersion = "v1"): string | null => {
    if (!ciphertext) return null;
    const colonIdx = ciphertext.indexOf(":");
    const ver = colonIdx > 0 ? ciphertext.slice(0, colonIdx) : fallbackVersion;
    const body = colonIdx > 0 ? ciphertext.slice(colonIdx + 1) : ciphertext;
    const [ivB64, tagB64, dataB64] = body.split(".");
    const key = keys[ver];
    if (!key || !ivB64 || !tagB64 || !dataB64) return null;
    try {
      const decipher = crypto.createDecipheriv(ALGO, key, Buffer.from(ivB64, "base64url"));
      decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
      return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64url")), decipher.final()]).toString("utf8");
    } catch {
      return null;
    }
  };

  return {
    activeVersion,
    encryptText,
    decryptText,
    encryptJson: (val) => encryptText(JSON.stringify(val)),
    decryptJson: <T>(c: string | null, v?: string) => {
      const text = decryptText(c, v);
      if (!text) return null;
      try { return JSON.parse(text) as T; } catch { return null; }
    },
  };
}
