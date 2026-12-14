import type { FastifyPluginAsync } from "fastify";
import type { AppEnv } from "../../config/env.js";
import { createMcpAuthController } from "./mcp.auth.controller.js";
import { createMcpController } from "./mcp.controller.js";
import { handleDemoVideoMcpRequest } from "./mcp.demo.js";
import type { McpService } from "./mcp.service.js";

export interface McpRoutesOptions {
  env: Pick<AppEnv, "INTERNAL_SERVICE_SECRET" | "FRONTEND_ORIGIN">;
  mcpService: McpService;
}

const strictRate = { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } };
const bodyCap = 65_536;

/** Register Universal MCP management, auth/OAuth, tool discovery & execution endpoints. */
export const mcpRoutes: FastifyPluginAsync<McpRoutesOptions> = async (app, opts) => {
  const ctrl = createMcpController(opts.mcpService, opts.env);
  const authCtrl = createMcpAuthController(opts.mcpService, opts.env);
  const auth = { preHandler: [app.authenticate] };

  app.get("/servers", auth, ctrl.list);
  app.get("/servers/:id", auth, ctrl.getDetails);
  app.post("/servers", { ...auth, bodyLimit: bodyCap, ...strictRate }, ctrl.create);
  app.patch("/servers/:id", { ...auth, bodyLimit: bodyCap }, ctrl.update);
  app.delete("/servers/:id", auth, ctrl.remove);
  app.post("/servers/:id/connect", { ...auth, ...strictRate }, ctrl.connect);
  app.post("/servers/:id/disconnect", auth, ctrl.disconnect);
  app.post("/servers/:id/reconnect", { ...auth, ...strictRate }, ctrl.connect);

  app.get("/servers/:id/tools", auth, ctrl.listTools);
  app.post("/servers/:id/tools/refresh", { ...auth, ...strictRate }, ctrl.connect);
  app.patch("/tools/:id", { ...auth, bodyLimit: bodyCap }, ctrl.toggleTool);
  app.post("/tools/:id/execute", { ...auth, bodyLimit: bodyCap, ...strictRate }, ctrl.executeTool);

  app.post("/auth/discover", { ...auth, bodyLimit: bodyCap, ...strictRate }, authCtrl.discover);
  app.post("/auth/oauth/start", { ...auth, bodyLimit: bodyCap, ...strictRate }, authCtrl.startOAuth);
  app.get("/auth/oauth/callback", authCtrl.oauthCallback);
  app.post("/auth/credentials", { ...auth, bodyLimit: bodyCap }, authCtrl.saveCredentials);
  app.post("/auth/refresh", { ...auth, bodyLimit: bodyCap, ...strictRate }, authCtrl.refreshAuth);
  app.delete("/auth/:connectionId", auth, authCtrl.deleteAuth);

  app.post("/internal/execute", { bodyLimit: bodyCap }, ctrl.executeInternal);
  app.all("/demo/video", handleDemoVideoMcpRequest);
};
