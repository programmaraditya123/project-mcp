import { Readable } from "node:stream";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { AppEnv } from "../../config/env.js";
import type { McpService } from "../mcp/mcp.controller.js";
import { chatStreamSchema, logsQuerySchema, modelSelectSchema, parseChatPayload } from "./chat.schema.js";
import type { createChatService } from "./chat.service.js";

export type ChatService = ReturnType<typeof createChatService>;

function resolveCallbackUrl(req: FastifyRequest, env: Pick<AppEnv, "PORT" | "FASTIFY_PUBLIC_URL">): string {
  if (env.FASTIFY_PUBLIC_URL) return `${env.FASTIFY_PUBLIC_URL.replace(/\/+$/, "")}/api/v1/mcp/internal/execute`;
  const host = String(req.headers.host ?? "");
  const proto = String(req.headers["x-forwarded-proto"] ?? "").split(",")[0].trim();
  const base = proto && host && !host.includes("localhost") && !host.includes("127.0.0.1")
    ? `${proto}://${host}`
    : `http://127.0.0.1:${env.PORT}`;
  return `${base}/api/v1/mcp/internal/execute`;
}

/** Map HTTP chat, model switcher, MCP tools, and Cassandra log endpoints to FastAPI. */
export function createChatController(
  chatService: ChatService,
  env: Pick<AppEnv, "PORT" | "FASTIFY_PUBLIC_URL">,
  mcpService?: McpService
) {
  const listModels = async (req: FastifyRequest, reply: FastifyReply) => {
    return reply.code(200).send(await chatService.listModels(req.id));
  };

  const selectModel = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseChatPayload(modelSelectSchema, req.body);
    return reply.code(200).send(await chatService.selectModel(body, req.id));
  };

  const listTools = async (req: FastifyRequest, reply: FastifyReply) => {
    const builtIn = await chatService.listTools(req.id);
    const external = mcpService ? await mcpService.buildExternalToolsForChat(req.user.sub) : [];
    const mappedExternal = external.map((t) => ({
      name: t.qualified_name,
      description: t.description,
      how_it_works: `Authenticated MCP tool "${t.tool_name}" on server "${t.server_name}".`,
      input_schema: t.input_schema,
    }));
    return reply.code(200).send({ tools: [...builtIn, ...mappedExternal] });
  };

  const getUserLogs = async (req: FastifyRequest, reply: FastifyReply) => {
    const query = parseChatPayload(logsQuerySchema, req.query);
    return reply.code(200).send(await chatService.getUserLogs(req.user.sub, query.limit, req.id));
  };

  const streamChat = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseChatPayload(chatStreamSchema, req.body);
    const externalTools = mcpService && body.enableTools ? await mcpService.buildExternalToolsForChat(req.user.sub) : [];
    const upstream = await chatService.openChatStream(
      { userId: req.user.sub, username: req.user.username, body, externalTools, toolCallbackUrl: resolveCallbackUrl(req, env) },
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
