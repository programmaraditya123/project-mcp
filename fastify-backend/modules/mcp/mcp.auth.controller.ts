import type { FastifyReply, FastifyRequest } from "fastify";
import type { AppEnv } from "../../config/env.js";
import { discoverAuthSchema, oauthStartSchema, parseMcpPayload, saveCredentialsSchema } from "./mcp.schema.js";
import type { McpService } from "./mcp.service.js";

interface OAuthCallbackQuery { code?: string; state?: string; error?: string; error_description?: string; format?: string; }

/** Handle HTTP endpoints for MCP auth discovery, OAuth 2.1 PKCE, and credential storage. */
export function createMcpAuthController(mcpService: McpService, env: Pick<AppEnv, "FRONTEND_ORIGIN">) {
  const { authService, registry } = mcpService;

  const discover = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseMcpPayload(discoverAuthSchema, req.body);
    return reply.code(200).send(await authService.discoverAuth(body.serverUrl));
  };

  const saveCredentials = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseMcpPayload(saveCredentialsSchema, req.body);
    const details = await registry.getServerDetails(req.user.sub, body.connectionId);
    await authService.saveCredentials(req.user.sub, details.server.id, body.authType, body.credentials);
    const updated = await registry.updateServer(req.user.sub, details.server.id, { authType: body.authType });
    return reply.code(200).send({ server: updated });
  };

  const startOAuth = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseMcpPayload(oauthStartSchema, req.body);
    return reply.code(200).send(await authService.startOAuth(req.user.sub, body.connectionId, body.scope));
  };

  const oauthCallback = async (req: FastifyRequest, reply: FastifyReply) => {
    const q = (req.query ?? {}) as OAuthCallbackQuery;
    const frontendBase = `${env.FRONTEND_ORIGIN.replace(/\/+$/, "")}/workspace`;
    try {
      const { userId, connectionId } = await authService.handleOAuthCallback({
        code: q.code, state: q.state, error: q.error, errorDescription: q.error_description,
      });
      const connected = await registry.connectServer(userId, connectionId).catch(() => null);
      if (q.format === "json") return reply.code(200).send({ status: "ok", connectionId, server: connected?.server ?? null });
      return reply.redirect(`${frontendBase}?mcpOAuth=success&connectionId=${encodeURIComponent(connectionId)}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "OAuth authorization failed";
      if (q.format === "json") return reply.code(400).send({ error: "AUTHENTICATION_FAILED", message: msg });
      return reply.redirect(`${frontendBase}?mcpOAuth=error&reason=${encodeURIComponent(msg)}`);
    }
  };

  const refreshAuth = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseMcpPayload(oauthStartSchema, req.body);
    const details = await registry.getServerDetails(req.user.sub, body.connectionId);
    if (details.server.authType !== "oauth2_1") {
      return reply.code(200).send({ refreshed: false, message: "Only OAuth 2.1 connections support token refresh" });
    }
    const ok = await authService.refreshOAuthById(req.user.sub, body.connectionId);
    if (!ok) return reply.code(401).send({ error: "REAUTHORIZATION_REQUIRED", message: "Refresh token invalid or revoked; please reconnect" });
    const { tools, server } = await registry.connectServer(req.user.sub, body.connectionId);
    return reply.code(200).send({ refreshed: true, server, tools });
  };

  const deleteAuth = async (req: FastifyRequest, reply: FastifyReply) => {
    const { connectionId } = req.params as { connectionId: string };
    await registry.getServerDetails(req.user.sub, connectionId);
    await authService.removeAuth(connectionId, req.user.sub);
    const server = await registry.disconnectServer(req.user.sub, connectionId);
    return reply.code(200).send({ status: "ok", server });
  };

  return { discover, saveCredentials, startOAuth, oauthCallback, refreshAuth, deleteAuth };
}
