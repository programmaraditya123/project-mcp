import type { CassandraLogConfig } from "../../config/cassandra.js";
import { shouldForwardLog } from "../../config/cassandra.js";
import type { AuditLogEvent, LogBatchPayload, LogDeliveryResult } from "./log.types.js";

export type FetchLike = typeof fetch;

/** Send a batch of audit logs synchronously to go-microservice (Cassandra). */
export async function forwardLogsToGo(
  config: CassandraLogConfig,
  events: AuditLogEvent[],
  fetchFn: FetchLike = fetch
): Promise<LogDeliveryResult> {
  if (!shouldForwardLog(config) || events.length === 0) {
    return { delivered: false };
  }

  const payload: LogBatchPayload = { events };

  try {
    const response = await fetchFn(config.endpointUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-internal-secret": config.internalSecret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(config.timeoutMs),
    });

    if (!response.ok) {
      return {
        delivered: false,
        statusCode: response.status,
        error: `go-microservice returned ${response.status}`,
      };
    }

    return { delivered: true, statusCode: response.status };
  } catch (err) {
    return {
      delivered: false,
      error: err instanceof Error ? err.message : "Unknown log forwarding error",
    };
  }
}
