import type { FastifyBaseLogger } from "fastify";
import type { DatabaseClient } from "../../config/db.js";
import type { AppEnv } from "../../config/env.js";
import { createLogService } from "../logs/log.service.js";
import { createMcpAuthService } from "./mcp.auth.service.js";
import { createMcpConnectionService } from "./mcp.client.js";
import { createMcpDiscoveryService } from "./mcp.discovery.js";
import { createMcpExecutionService } from "./mcp.execution.js";
import { createMcpConnectionPool } from "./mcp.pool.js";
import { createMcpRegistryService } from "./mcp.registry.js";
import { createSsrfGuard } from "./mcp.ssrf.js";

/** Compose the complete modular Universal MCP Integration subsystem. */
export function createMcpService(db: DatabaseClient, env: AppEnv, logger?: Pick<FastifyBaseLogger, "info" | "warn">) {
  const ssrfGuard = createSsrfGuard(env);
  const logService = createLogService(env, logger ?? { info: () => undefined, warn: () => undefined });
  const pool = createMcpConnectionPool();
  const authService = createMcpAuthService(db.query, env, ssrfGuard);
  const connService = createMcpConnectionService(authService, ssrfGuard, pool);
  const discoveryService = createMcpDiscoveryService(db, connService);
  const executionService = createMcpExecutionService(db, connService, authService, logService);
  const registry = createMcpRegistryService({
    db,
    ssrfGuard,
    authService,
    connService,
    discoveryService,
    executionService,
  });

  return {
    registry,
    authService,
    pool,
    closePool: () => pool.closeAll(),
    buildExternalToolsForChat: registry.buildExternalToolsForChat,
  };
}

export type McpService = ReturnType<typeof createMcpService>;
