import { OAuth2Client } from "google-auth-library";
import type { GoogleTokenClaims } from "./auth.types.js";

export type GoogleTokenVerifier = (idToken: string) => Promise<GoogleTokenClaims>;

/** Create a Google ID Token verifier bound to the configured GOOGLE_CLIENT_ID. */
export function createGoogleTokenVerifier(clientId: string): GoogleTokenVerifier {
  const client = new OAuth2Client(clientId);

  return async (idToken: string): Promise<GoogleTokenClaims> => {
    try {
      const ticket = await client.verifyIdToken({
        idToken,
        audience: clientId,
      });
      const payload = ticket.getPayload();

      if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
        const err = new Error("Google account email must be verified") as Error & {
          statusCode?: number;
        };
        err.statusCode = 401;
        throw err;
      }

      return {
        sub: payload.sub,
        email: payload.email.toLowerCase(),
        emailVerified: true,
        name: payload.name || payload.email.split("@")[0],
        picture: payload.picture ?? null,
      };
    } catch (err) {
      if ((err as { statusCode?: number }).statusCode === 401) {
        throw err;
      }
      const authErr = new Error("Invalid or expired Google credential") as Error & {
        statusCode?: number;
      };
      authErr.statusCode = 401;
      throw authErr;
    }
  };
}
