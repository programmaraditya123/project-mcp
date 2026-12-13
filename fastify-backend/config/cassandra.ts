import type { AppEnv } from "./env.js";

export interface CassandraLogConfig {
  endpointUrl: string;
  internalSecret: string;
  timeoutMs: number;
  maxBatchSize: number;
  enabled: boolean;
}

export const DEFAULT_LOG_TIMEOUT_MS = 1500;
export const DEFAULT_LOG_BATCH_SIZE = 25;

/** Build synchronous log-forwarding config targeting go-microservice (Cassandra writer). */
export function getCassandraLogConfig(
  env: Pick<AppEnv, "GO_LOG_URL" | "INTERNAL_SERVICE_SECRET" | "NODE_ENV">
): CassandraLogConfig {
  const baseUrl = env.GO_LOG_URL.replace(/\/+$/, "");
  return {
    endpointUrl: `${baseUrl}/internal/v1/logs`,
    internalSecret: env.INTERNAL_SERVICE_SECRET,
    timeoutMs: DEFAULT_LOG_TIMEOUT_MS,
    maxBatchSize: DEFAULT_LOG_BATCH_SIZE,
    enabled: env.NODE_ENV !== "test",
  };
}

/** Return default Cassandra keyspace metadata for health/diagnostics. */
export function getCassandraLogMeta(): {
  keyspace: string;
  tables: readonly string[];
} {
  return {
    keyspace: "project_mcp_logs",
    tables: ["auth_logs", "mcp_tool_logs", "api_error_logs"],
  };
}

/** Determine whether a log forwarding attempt should execute. */
export function shouldForwardLog(config: CassandraLogConfig): boolean {
  return (
    config.enabled &&
    config.endpointUrl.length > 0 &&
    config.internalSecret.length > 0
  );
}
