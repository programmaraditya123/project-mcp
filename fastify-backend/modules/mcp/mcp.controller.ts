import type { FastifyReply, FastifyRequest } from "fastify";
import type { AppEnv } from "../../config/env.js";
import { createMcpServerSchema, executeToolSchema, internalExecuteSchema, parseMcpPayload, toggleToolSchema, updateMcpServerSchema } from "./mcp.schema.js";
import type { McpService } from "./mcp.service.js";

const paramId = (req: FastifyRequest) => (req.params as { id: string }).id;

/** Handle HTTP endpoints for MCP servers, connections, and tool execution. */
export function createMcpController(mcpService: McpService, env: Pick<AppEnv, "INTERNAL_SERVICE_SECRET">) {
  const { registry } = mcpService;

  const list = async (req: FastifyRequest, reply: FastifyReply) =>
    reply.code(200).send({ servers: await registry.listServers(req.user.sub) });

  const getDetails = async (req: FastifyRequest, reply: FastifyReply) =>
    reply.code(200).send(await registry.getServerDetails(req.user.sub, paramId(req)));

  const create = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseMcpPayload(createMcpServerSchema, req.body);
    return reply.code(201).send(await registry.registerServer(req.user.sub, body));
  };

  const update = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseMcpPayload(updateMcpServerSchema, req.body);
    return reply.code(200).send({ server: await registry.updateServer(req.user.sub, paramId(req), body) });
  };

  const remove = async (req: FastifyRequest, reply: FastifyReply) => {
    await registry.deleteServer(req.user.sub, paramId(req));
    return reply.code(200).send({ status: "ok", deleted: true });
  };

  const connect = async (req: FastifyRequest, reply: FastifyReply) =>
    reply.code(200).send(await registry.connectServer(req.user.sub, paramId(req)));

  const disconnect = async (req: FastifyRequest, reply: FastifyReply) =>
    reply.code(200).send({ server: await registry.disconnectServer(req.user.sub, paramId(req)) });

  const listTools = async (req: FastifyRequest, reply: FastifyReply) => {
    const details = await registry.getServerDetails(req.user.sub, paramId(req));
    return reply.code(200).send({ server: details.server, tools: details.tools });
  };

  const toggleTool = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseMcpPayload(toggleToolSchema, req.body);
    return reply.code(200).send({ tool: await registry.toggleTool(req.user.sub, paramId(req), body.isEnabled) });
  };

  const executeTool = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseMcpPayload(executeToolSchema, req.body);
    return reply.code(200).send(await registry.executeToolById(req.user.sub, paramId(req), body.arguments, req.id));
  };

  const executeInternal = async (req: FastifyRequest, reply: FastifyReply) => {
    const secret = String(req.headers["x-internal-secret"] ?? "");
    if (!env.INTERNAL_SERVICE_SECRET || secret !== env.INTERNAL_SERVICE_SECRET) {
      return reply.code(403).send({ error: "FORBIDDEN", message: "Invalid internal secret" });
    }
    const body = parseMcpPayload(internalExecuteSchema, req.body);
    return reply.code(200).send(await registry.executeInternalTool({ userId: body.user_id, serverId: body.server_id, toolName: body.tool_name, args: body.arguments, requestId: req.id }));
  };

  return { list, getDetails, create, update, remove, connect, disconnect, listTools, toggleTool, executeTool, executeInternal };
}
