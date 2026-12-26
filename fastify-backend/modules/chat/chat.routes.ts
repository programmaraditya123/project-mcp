import type { FastifyInstance, FastifyRequest } from "fastify";
import { createFastApiClient } from "../proxy/fastapi.client.js";

export interface ChatRoutesOptions {
  fastApiBaseUrl?: string;
  internalSecret?: string;
}

function resolveUserId(app: FastifyInstance, request: FastifyRequest): string {
  const authHeader = request.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    try {
      return app.authTokens.verifyAccessToken(authHeader.slice(7)).sub;
    } catch {
      /* fall through to guest scope for non-persisted chat previews */
    }
  }
  const guest = request.headers["x-guest-session"];
  return typeof guest === "string" && guest.length > 0 ? `guest:${guest.slice(0, 48)}` : "guest:anonymous";
}

/** Public chat & gateway proxy routes forwarding securely to fastapi-microservice. */
export async function chatRoutes(app: FastifyInstance, options: ChatRoutesOptions = {}): Promise<void> {
  const client = createFastApiClient({
    baseUrl: options.fastApiBaseUrl,
    internalSecret: options.internalSecret,
  });

  app.get("/tools", async (request, reply) => {
    const res = await client.request({
      method: "GET",
      path: "/internal/v1/gateway/tools",
      requestId: String(request.id),
    });
    return reply.code(res.status).send(res.data);
  });

  app.post("/send", async (request, reply) => {
    const body = (request.body ?? {}) as { message?: string; conversation_id?: string | null; attachments?: string[] };
    if (!body.message || !body.message.trim()) {
      return reply.code(400).send({ error: "VALIDATION_ERROR", message: "Message is required", requestId: String(request.id) });
    }
    const res = await client.request({
      method: "POST",
      path: "/internal/v1/chat/send",
      requestId: String(request.id),
      body: {
        user_id: resolveUserId(app, request),
        conversation_id: body.conversation_id ?? null,
        message: body.message,
        attachments: Array.isArray(body.attachments) ? body.attachments : [],
      },
    });
    return reply.code(res.status).send(res.data);
  });

  app.get("/conversations", { preHandler: [app.authenticate] }, async (request, reply) => {
    const res = await client.request({
      method: "GET",
      path: "/internal/v1/chat/conversations",
      requestId: String(request.id),
      query: { user_id: request.authUser?.sub },
    });
    return reply.code(res.status).send(res.data);
  });

  app.get<{ Params: { conversationId: string } }>("/conversations/:conversationId/messages", { preHandler: [app.authenticate] }, async (request, reply) => {
    const res = await client.request({
      method: "GET",
      path: `/internal/v1/chat/conversations/${encodeURIComponent(request.params.conversationId)}/messages`,
      requestId: String(request.id),
      query: { user_id: request.authUser?.sub },
    });
    return reply.code(res.status).send(res.data);
  });
}
