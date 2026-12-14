import type { FastifyBaseLogger } from "fastify";
import { getCassandraLogConfig, type CassandraLogConfig } from "../../config/cassandra.js";
import type { AppEnv } from "../../config/env.js";
import { forwardLogsToGo, type FetchLike } from "./log.client.js";
import { buildAuditEvent, type AuditLogEvent } from "./log.types.js";

export interface AuthLogInput {
  action: string;
  status: "ok" | "error";
  requestId: string;
  userId?: string;
  username?: string;
  bloomHit?: boolean;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}

export interface LogService {
  emitAuthEvent: (input: AuthLogInput) => Promise<void>;
  emitMcpEvent: (input: AuthLogInput & { latencyMs?: number }) => Promise<void>;
}

/** Create log service that forwards sanitized events to go-microservice (Cassandra). */
export function createLogService(
  env: Pick<AppEnv, "GO_LOG_URL" | "INTERNAL_SERVICE_SECRET" | "NODE_ENV">,
  logger: Pick<FastifyBaseLogger, "info" | "warn">,
  fetchFn: FetchLike = fetch
): LogService {
  const config: CassandraLogConfig = getCassandraLogConfig(env);

  const emitCategory = async (category: "auth" | "mcp_tool", input: AuthLogInput & { latencyMs?: number }) => {
    const event: AuditLogEvent = buildAuditEvent({ category, ...input });
    const result = await forwardLogsToGo(config, [event], fetchFn);
    if (!result.delivered && result.error) {
      logger.warn({ requestId: input.requestId, action: input.action, reason: result.error }, "Cassandra log forwarding skipped/unavailable");
    } else if (!result.delivered) {
      logger.info({ event }, "Audit event recorded locally");
    }
  };

  return {
    emitAuthEvent: (input) => emitCategory("auth", input),
    emitMcpEvent: (input) => emitCategory("mcp_tool", input),
  };
}
