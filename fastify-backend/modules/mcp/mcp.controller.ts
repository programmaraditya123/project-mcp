import crypto from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { AppEnv } from "../../config/env.js";
import { handleDemoVideoMcpRequest } from "./mcp.demo.js";
import {
  createMcpServerSchema,
  executeMcpToolSchema,
  internalExecuteMcpSchema,
  parseMcpPayload,
  updateMcpServerSchema,
} from "./mcp.schema.js";
import type { createMcpService } from "./mcp.service.js";

export type McpService = ReturnType<typeof createMcpService>;

function verifyInternalSecret(req: FastifyRequest, expected: string): boolean {
  const provided = String(req.headers["x-internal-secret"] ?? "");
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

/** Map HTTP & internal callback requests to user-owned MCP server service calls. */
export function createMcpController(
  mcpService: McpService,
  env: Pick<AppEnv, "INTERNAL_SERVICE_SECRET">
) {
  const listServers = async (req: FastifyRequest, reply: FastifyReply) => {
    const servers = await mcpService.listUserServers(req.user.sub);
    return reply.code(200).send({ servers });
  };

  const createServer = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseMcpPayload(createMcpServerSchema, req.body);
    const server = await mcpService.registerServer(req.user.sub, body);
    return reply.code(201).send({ server });
  };

  const updateServer = async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const body = parseMcpPayload(updateMcpServerSchema, req.body);
    const server = await mcpService.updateServer(req.user.sub, req.params.id, body);
    return reply.code(200).send({ server });
  };

  const discoverServer = async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const server = await mcpService.discoverTools(req.user.sub, req.params.id);
    return reply.code(200).send({ server });
  };

  const executeTool = async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const body = parseMcpPayload(executeMcpToolSchema, req.body);
    const output = await mcpService.executeTool(req.user.sub, req.params.id, body.toolName, body.arguments);
    return reply.code(200).send(output);
  };

  const deleteServer = async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    await mcpService.deleteServer(req.user.sub, req.params.id);
    return reply.code(204).send();
  };

  const internalExecute = async (req: FastifyRequest, reply: FastifyReply) => {
    if (!verifyInternalSecret(req, env.INTERNAL_SERVICE_SECRET)) {
      return reply.code(401).send({ error: "UNAUTHORIZED", message: "Invalid internal secret" });
    }
    const body = parseMcpPayload(internalExecuteMcpSchema, req.body);
    const output = await mcpService.executeTool(body.user_id, body.server_id, body.tool_name, body.arguments);
    return reply.code(200).send(output);
  };

  return {
    listServers, createServer, updateServer, discoverServer,
    executeTool, deleteServer, internalExecute, demoVideoMcp: handleDemoVideoMcpRequest,
  };
}
