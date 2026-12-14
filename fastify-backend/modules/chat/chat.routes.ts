import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import type { AppEnv } from "../../config/env.js";
import type { McpService } from "../mcp/mcp.service.js";
import { createChatController } from "./chat.controller.js";
import { createChatService, type FetchLike } from "./chat.service.js";
import { createConversationController } from "./conversation.controller.js";
import { createConversationService } from "./conversation.service.js";

export interface ChatRoutesOptions {
  env: Pick<AppEnv, "FASTAPI_URL" | "INTERNAL_SERVICE_SECRET" | "PORT" | "FASTIFY_PUBLIC_URL">;
  fetchFn?: FetchLike;
  mcpService?: McpService;
}

/** Register authenticated AI chat, model switcher, MCP tools, logs, and conversation history routes. */
export const chatRoutes: FastifyPluginAsync<ChatRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: ChatRoutesOptions
) => {
  const service = createChatService(opts.env, opts.fetchFn);
  const controller = createChatController(service, opts.env, opts.mcpService);
  const convService = createConversationService(opts.env, opts.fetchFn);
  const convController = createConversationController(convService);

  fastify.get("/models", { preHandler: [fastify.authenticate] }, controller.listModels);
  fastify.post(
    "/models/select",
    { preHandler: [fastify.authenticate], config: { rateLimit: { max: 30, timeWindow: "1 minute" } } },
    controller.selectModel
  );
  fastify.get("/tools", { preHandler: [fastify.authenticate] }, controller.listTools);
  fastify.get("/logs", { preHandler: [fastify.authenticate] }, controller.getUserLogs);
  fastify.post(
    "/stream",
    { preHandler: [fastify.authenticate], config: { rateLimit: { max: 40, timeWindow: "1 minute" } } },
    controller.streamChat
  );
  fastify.get("/conversations", { preHandler: [fastify.authenticate] }, convController.listConversations);
  fastify.get("/conversations/:conversationId", { preHandler: [fastify.authenticate] }, convController.getConversation);
  fastify.patch("/conversations/:conversationId", { preHandler: [fastify.authenticate] }, convController.updateConversation);
  fastify.delete("/conversations/:conversationId", { preHandler: [fastify.authenticate] }, convController.deleteConversation);
};
