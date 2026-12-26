import type { FastifyInstance } from "fastify";
import { createAuthController } from "./auth.controller.js";
import { createDefaultAuthProviders, type AuthProviderClients } from "./auth.providers.js";
import { createAuthService } from "./auth.service.js";
import { COUNTRY_DIAL_CODES } from "./auth.types.js";

export interface AuthRoutesOptions {
  providers?: AuthProviderClients;
}

const SUPPORTED_COUNTRIES = [
  { code: "IN", name: "India", dialCode: COUNTRY_DIAL_CODES.IN },
  { code: "US", name: "United States", dialCode: COUNTRY_DIAL_CODES.US },
  { code: "CA", name: "Canada", dialCode: COUNTRY_DIAL_CODES.CA },
] as const;

/** Register authentication, username Bloom check, refresh, and voice-ready routes. */
export async function authRoutes(
  app: FastifyInstance,
  options: AuthRoutesOptions = {},
): Promise<void> {
  const providers = options.providers ?? createDefaultAuthProviders();
  const authService = createAuthService({
    neondb: app.neondb,
    bloom: app.bloom,
    authTokens: app.authTokens,
    providers,
  });
  const controller = createAuthController(authService, app.authTokens);

  app.get("/countries", async (_request, reply) => {
    return reply.code(200).send({ countries: SUPPORTED_COUNTRIES });
  });

  app.get("/username/check", controller.checkUsername);
  app.post("/google", controller.googleAuth);
  app.post("/phone/send", controller.sendPhoneCode);
  app.post("/phone/verify", controller.verifyPhoneCode);
  app.post("/voice/enroll", controller.voiceStatus);
  app.post("/voice/verify", controller.voiceStatus);
  app.get("/voice/status", controller.voiceStatus);
  app.post("/refresh", controller.refresh);
  app.post("/logout", controller.logout);
  app.get("/me", { preHandler: [app.authenticate] }, controller.me);
}
