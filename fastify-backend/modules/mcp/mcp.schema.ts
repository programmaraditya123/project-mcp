import { AjvJsonSchemaValidator } from "@modelcontextprotocol/sdk/validation/ajv";
import { z } from "zod";

const jwtSigningSchema = z.object({
  algorithm: z.enum(["HS256", "RS256", "ES256"]),
  secretOrPrivateKey: z.string().min(8).max(16384),
  issuer: z.string().trim().min(1).max(255),
  subject: z.string().trim().min(1).max(255),
  audience: z.string().trim().min(1).max(255),
  expiresInSeconds: z.number().int().min(30).max(86_400).default(300),
  keyId: z.string().trim().max(128).optional(),
  additionalClaims: z.record(z.string(), z.unknown()).optional(),
});

export const authCredentialsSchema = z.object({
  headerName: z.string().trim().min(1).max(128).optional(),
  headerPrefix: z.string().trim().max(32).optional(),
  apiKey: z.string().min(1).max(4096).optional(),
  extraHeaders: z.record(z.string(), z.string()).optional(),
  jwtToken: z.string().min(10).max(8192).optional(),
  jwtSign: jwtSigningSchema.optional(),
  username: z.string().min(1).max(512).optional(),
  password: z.string().min(1).max(4096).optional(),
  customHeaders: z.record(z.string(), z.string()).optional(),
  oauthClientId: z.string().trim().min(1).max(512).optional(),
  oauthClientSecret: z.string().min(1).max(4096).optional(),
  oauthScope: z.string().trim().max(512).optional(),
});

export const createMcpServerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  serverUrl: z.string().trim().url(),
  transportType: z.enum(["streamable_http", "sse"]).default("streamable_http"),
  authType: z.enum(["none", "oauth2_1", "api_key", "jwt_bearer", "jwt_sign", "basic", "custom_headers"]).default("none"),
  credentials: authCredentialsSchema.optional(),
  autoConnect: z.boolean().default(true),
});

export const updateMcpServerSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  serverUrl: z.string().trim().url().optional(),
  transportType: z.enum(["streamable_http", "sse"]).optional(),
  authType: z.enum(["none", "oauth2_1", "api_key", "jwt_bearer", "jwt_sign", "basic", "custom_headers"]).optional(),
  credentials: authCredentialsSchema.optional(),
});

export const saveCredentialsSchema = z.object({
  connectionId: z.string().uuid(),
  authType: z.enum(["none", "oauth2_1", "api_key", "jwt_bearer", "jwt_sign", "basic", "custom_headers"]),
  credentials: authCredentialsSchema,
});

export const discoverAuthSchema = z.object({ serverUrl: z.string().trim().url() });
export const oauthStartSchema = z.object({ connectionId: z.string().uuid(), scope: z.string().trim().max(512).optional() });
export const toggleToolSchema = z.object({ isEnabled: z.boolean() });
export const executeToolSchema = z.object({ arguments: z.record(z.string(), z.unknown()).default({}) });
export const internalExecuteSchema = z.object({ user_id: z.string().min(1), server_id: z.string().min(1), tool_name: z.string().min(1), arguments: z.record(z.string(), z.unknown()).default({}) });

const ajvProvider = new AjvJsonSchemaValidator();

/** Parse and validate an incoming HTTP body using Zod. */
export function parseMcpPayload<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw Object.assign(new Error(msg || "Invalid MCP payload"), { statusCode: 400, code: "VALIDATION_ERROR" });
  }
  return parsed.data;
}

/** Validate MCP tool input arguments against the tool's JSON Schema via Ajv. */
export function validateToolInputWithAjv(schema: Record<string, unknown>, args: Record<string, unknown>): void {
  const validator = ajvProvider.getValidator(schema && Object.keys(schema).length > 0 ? schema : { type: "object" });
  const result = validator(args);
  if (!result.valid) {
    throw Object.assign(new Error(result.errorMessage || "Tool arguments failed schema validation"), { statusCode: 400, code: "TOOL_SCHEMA_VALIDATION_ERROR" });
  }
}
