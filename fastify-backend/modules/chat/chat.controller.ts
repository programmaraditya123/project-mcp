import { Readable } from "node:stream";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import type { FastifyReply, FastifyRequest } from "fastify";
import {
  chatStreamSchema,
  logsQuerySchema,
  modelSelectSchema,
  parseChatPayload,
} from "./chat.schema.js";
import type { createChatService } from "./chat.service.js";

export type ChatService = ReturnType<typeof createChatService>;

/** Map HTTP chat, model switcher, built-in tools, and Cassandra log endpoints to FastAPI. */
export function createChatController(chatService: ChatService) {
  const listModels = async (req: FastifyRequest, reply: FastifyReply) => {
    const catalog = await chatService.listModels(req.id);
    return reply.code(200).send(catalog);
  };

  const selectModel = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseChatPayload(modelSelectSchema, req.body);
    const catalog = await chatService.selectModel(body, req.id);
    return reply.code(200).send(catalog);
  };

  const listTools = async (req: FastifyRequest, reply: FastifyReply) => {
    const tools = await chatService.listTools(req.id);
    return reply.code(200).send({ tools });
  };

  const getUserLogs = async (req: FastifyRequest, reply: FastifyReply) => {
    const query = parseChatPayload(logsQuerySchema, req.query);
    const logs = await chatService.getUserLogs(req.user.sub, query.limit, req.id);
    return reply.code(200).send(logs);
  };

  const streamChat = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseChatPayload(chatStreamSchema, req.body);
    const upstream = await chatService.openChatStream(
      { userId: req.user.sub, username: req.user.username, body },
      req.id
    );
    const stream = Readable.fromWeb(upstream.body as unknown as NodeWebReadableStream);
    return reply
      .code(200)
      .header("content-type", "text/event-stream; charset=utf-8")
      .header("cache-control", "no-cache, no-transform")
      .header("x-accel-buffering", "no")
      .send(stream);
  };

  return { listModels, selectModel, listTools, getUserLogs, streamChat };
}
