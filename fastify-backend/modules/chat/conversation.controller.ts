import type { FastifyReply, FastifyRequest } from "fastify";
import { parseChatPayload } from "./chat.schema.js";
import {
  conversationListQuerySchema,
  conversationParamsSchema,
  conversationUpdateSchema,
} from "./conversation.schema.js";
import type { createConversationService } from "./conversation.service.js";

export type ConversationService = ReturnType<typeof createConversationService>;

/** Handle authenticated user conversation list, detail, rename/pin, and delete HTTP requests. */
export function createConversationController(service: ConversationService) {
  const listConversations = async (req: FastifyRequest, reply: FastifyReply) => {
    const query = parseChatPayload(conversationListQuerySchema, req.query);
    return reply.code(200).send(await service.list(req.user.sub, query.limit, req.id));
  };

  const getConversation = async (req: FastifyRequest, reply: FastifyReply) => {
    const params = parseChatPayload(conversationParamsSchema, req.params);
    return reply.code(200).send(await service.get(req.user.sub, params.conversationId, req.id));
  };

  const updateConversation = async (req: FastifyRequest, reply: FastifyReply) => {
    const params = parseChatPayload(conversationParamsSchema, req.params);
    const body = parseChatPayload(conversationUpdateSchema, req.body);
    return reply.code(200).send(await service.update(req.user.sub, params.conversationId, body, req.id));
  };

  const deleteConversation = async (req: FastifyRequest, reply: FastifyReply) => {
    const params = parseChatPayload(conversationParamsSchema, req.params);
    return reply.code(200).send(await service.remove(req.user.sub, params.conversationId, req.id));
  };

  return {
    listConversations,
    getConversation,
    updateConversation,
    deleteConversation,
  };
}
