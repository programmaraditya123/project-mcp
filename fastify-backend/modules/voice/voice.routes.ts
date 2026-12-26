import type { FastifyInstance } from "fastify";
import { createFastApiClient } from "../proxy/fastapi.client.js";

export interface VoiceRoutesOptions {
  fastApiBaseUrl?: string;
  internalSecret?: string;
}

/** Public voice authentication proxy routes forwarding securely to fastapi-microservice. */
export async function voiceRoutes(app: FastifyInstance, options: VoiceRoutesOptions = {}): Promise<void> {
  const client = createFastApiClient({
    baseUrl: options.fastApiBaseUrl,
    internalSecret: options.internalSecret,
  });

  app.get("/providers", async (request, reply) => {
    const res = await client.request({
      method: "GET",
      path: "/internal/v1/voice/providers",
      requestId: String(request.id),
    });
    return reply.code(res.status).send(res.data);
  });

  app.post("/challenge", async (request, reply) => {
    const res = await client.request({
      method: "POST",
      path: "/internal/v1/voice/challenge",
      requestId: String(request.id),
    });
    return reply.code(res.status).send(res.data);
  });

  app.post("/enroll", { preHandler: [app.authenticate] }, async (request, reply) => {
    const body = (request.body ?? {}) as Record<string, unknown>;
    const res = await client.request<{ enrolled?: boolean; voice_profile_id?: string }>({
      method: "POST",
      path: "/internal/v1/voice/enroll",
      requestId: String(request.id),
      body: { ...body, user_id: request.authUser?.sub },
    });

    if (res.status === 200 && res.data?.enrolled && res.data?.voice_profile_id && app.neondb.isConfigured) {
      await app.neondb.query(
        "UPDATE public.users SET voice_enabled = TRUE, voice_profile_id = $2, voice_enrolled_at = NOW(), updated_at = NOW() WHERE id = $1",
        [request.authUser?.sub, res.data.voice_profile_id],
      ).catch((err) => app.log.warn({ err }, "Could not persist voice enrollment flag to Neon"));
    }
    return reply.code(res.status).send(res.data);
  });

  app.post("/verify", async (request, reply) => {
    const body = (request.body ?? {}) as Record<string, unknown>;
    const res = await client.request({
      method: "POST",
      path: "/internal/v1/voice/verify",
      requestId: String(request.id),
      body,
    });
    return reply.code(res.status).send(res.data);
  });
}
