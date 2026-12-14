import { z } from "zod";

const authConfigSchema = z.object({
  bearerToken: z.string().min(1).max(4096).optional(),
  apiKeyHeader: z.string().min(1).max(128).optional(),
  apiKeyValue: z.string().min(1).max(4096).optional(),
  customHeaders: z.record(z.string(), z.string()).optional(),
});

export const createMcpServerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  serverUrl: z.string().trim().url().refine((u) => u.startsWith("http://") || u.startsWith("https://"), "Must be http or https URL"),
  transport: z.enum(["streamable_http", "sse"]).default("streamable_http"),
  authType: z.enum(["none", "bearer", "api_key", "custom_headers"]).default("none"),
  auth: authConfigSchema.optional(),
  enabled: z.boolean().default(true),
});

export const updateMcpServerSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  serverUrl: z.string().trim().url().optional(),
  transport: z.enum(["streamable_http", "sse"]).optional(),
  authType: z.enum(["none", "bearer", "api_key", "custom_headers"]).optional(),
  auth: authConfigSchema.optional(),
  enabled: z.boolean().optional(),
});

export const executeMcpToolSchema = z.object({
  toolName: z.string().trim().min(1).max(128),
  arguments: z.record(z.string(), z.unknown()).default({}),
});

export const internalExecuteMcpSchema = z.object({
  user_id: z.string().min(1),
  server_id: z.string().min(1),
  tool_name: z.string().min(1),
  arguments: z.record(z.string(), z.unknown()).default({}),
});

/** Parse and validate MCP payload with Zod, throwing 400 on validation failure. */
export function parseMcpPayload<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => i.message).join("; ");
    throw Object.assign(new Error(msg || "Invalid MCP request"), { statusCode: 400, code: "VALIDATION_ERROR" });
  }
  return parsed.data;
}

/** Validate tool arguments against required properties in tool's JSON Schema. */
export function validateToolArgsAgainstSchema(schema: Record<string, unknown>, args: Record<string, unknown>): void {
  const required = Array.isArray(schema.required) ? (schema.required as string[]) : [];
  for (const field of required) {
    if (args[field] === undefined || args[field] === null) {
      throw Object.assign(new Error(`Missing required tool argument: ${field}`), { statusCode: 400, code: "INVALID_TOOL_ARGS" });
    }
  }
}
