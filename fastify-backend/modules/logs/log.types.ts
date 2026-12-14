export type LogCategory = "auth" | "mcp_tool" | "api";
export type LogStatus = "ok" | "error";

export interface AuditLogEvent {
  category: LogCategory;
  action: string;
  status: LogStatus;
  requestId: string;
  userId?: string;
  username?: string;
  bloomHit?: boolean;
  ipAddress?: string;
  latencyMs?: number;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

export interface LogBatchPayload {
  events: AuditLogEvent[];
}

export interface LogDeliveryResult {
  delivered: boolean;
  statusCode?: number;
  error?: string;
}

const SENSITIVE_KEYS = ["password", "token", "secret", "credential", "cookie", "authorization", "apikey", "api_key", "private"];

/** Strip sensitive keys from metadata before forwarding to Cassandra logger. */
export function sanitizeLogMetadata(
  input?: Record<string, unknown>
): Record<string, unknown> | undefined {
  if (!input) return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    const lower = key.toLowerCase();
    const isSensitive = SENSITIVE_KEYS.some((term) => lower.includes(term));
    cleaned[key] = isSensitive ? "[REDACTED]" : value;
  }
  return cleaned;
}

/** Build a normalized audit event with current ISO timestamp. */
export function buildAuditEvent(
  event: Omit<AuditLogEvent, "timestamp">
): AuditLogEvent {
  return {
    ...event,
    metadata: sanitizeLogMetadata(event.metadata),
    timestamp: new Date().toISOString(),
  };
}
