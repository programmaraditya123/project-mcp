import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce
    .number()
    .int()
    .positive()
    .default(Number(process.env.X_ZOHO_CATALYST_LISTEN_PORT || 4000)),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  FRONTEND_ORIGIN: z.string().url().default("https://mcps.vidorahub.com"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  REDIS_URL: z.string().min(1, "REDIS_URL is required"),
  GOOGLE_CLIENT_ID: z.string().min(1, "GOOGLE_CLIENT_ID is required"),
  JWT_ACCESS_SECRET: z.string().min(16, "JWT_ACCESS_SECRET must be at least 16 chars"),
  JWT_REFRESH_SECRET: z.string().min(16, "JWT_REFRESH_SECRET must be at least 16 chars"),
  FASTAPI_URL: z.string().url().default("http://localhost:8000"),
  GO_LOG_URL: z.string().url().default("http://localhost:8080"),
  INTERNAL_SERVICE_SECRET: z.string().min(8).default("dev-internal-secret"),
  MCP_ENCRYPTION_SECRET: z.string().min(16).optional(),
  MCP_ENCRYPTION_KEYS_JSON: z.string().optional(),
  MCP_OAUTH_REDIRECT_URI: z.string().url().optional(),
  ALLOW_LOCAL_MCP: z.coerce.boolean().default(false),
  FASTIFY_PUBLIC_URL: z.string().url().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

/** Parse and validate environment variables against the service schema. */
export function parseEnv(raw: NodeJS.ProcessEnv): AppEnv {
  const effectiveRaw: NodeJS.ProcessEnv = {
    ...raw,
    PORT: raw.X_ZOHO_CATALYST_LISTEN_PORT || raw.PORT,
  };
  const parsed = envSchema.safeParse(effectiveRaw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return parsed.data;
}

let cachedEnv: AppEnv | null = null;

/** Return validated singleton environment config. */
export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

/** Reset cached env (intended for tests only). */
export function resetEnvCache(): void {
  cachedEnv = null;
}
