import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import type { AppEnv } from "../../config/env.js";
import { createMcpController, type McpService } from "./mcp.controller.js";
import { createMcpService } from "./mcp.service.js";

export interface McpRoutesOptions {
  env: Pick<AppEnv, "JWT_ACCESS_SECRET" | "MCP_ENCRYPTION_SECRET" | "INTERNAL_SERVICE_SECRET">;
  mcpService?: McpService;
}

/** Register user MCP server management, internal tool callback, and demo Video MCP server. */
export const mcpRoutes: FastifyPluginAsync<McpRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: McpRoutesOptions
) => {
  const service = opts.mcpService ?? createMcpService(fastify.db, opts.env);
  const controller = createMcpController(service, opts.env);

  fastify.get("/servers", { preHandler: [fastify.authenticate] }, controller.listServers);
  fastify.post(
    "/servers",
    { preHandler: [fastify.authenticate], config: { rateLimit: { max: 20, timeWindow: "1 minute" } } },
    controller.createServer
  );
  fastify.patch<{ Params: { id: string } }>("/servers/:id", { preHandler: [fastify.authenticate] }, controller.updateServer);
  fastify.post<{ Params: { id: string } }>("/servers/:id/discover", { preHandler: [fastify.authenticate] }, controller.discoverServer);
  fastify.post<{ Params: { id: string } }>(
    "/servers/:id/execute",
    { preHandler: [fastify.authenticate], config: { rateLimit: { max: 60, timeWindow: "1 minute" } } },
    controller.executeTool
  );
  fastify.delete<{ Params: { id: string } }>("/servers/:id", { preHandler: [fastify.authenticate] }, controller.deleteServer);

  fastify.post("/internal/execute", controller.internalExecute);
  fastify.route({
    method: ["GET", "POST", "DELETE"],
    url: "/demo/video",
    handler: controller.demoVideoMcp,
  });
};
