const fs = require("node:fs");
const path = require("node:path");
const { parseEnv } = require("node:util");

const root = path.resolve(__dirname, "..");
const cliRoot = process.env.CATALYST_CLI_ROOT || path.join(process.env.APPDATA || "", "npm/node_modules/zcatalyst-cli");
const cli = (name) => require(path.join(cliRoot, "lib", name));
const apply = process.argv.includes("--apply");

async function main() {
  const rc = JSON.parse(fs.readFileSync(path.join(root, ".catalystrc"), "utf8"));
  const project = rc.projects.find((p) => p.idx === rc.actives.project);
  const env = project.env.find((e) => e.idx === rc.actives.env);
  if (env.name !== "Development") throw new Error("Only Development environment is targeted.");

  cli("runtime-store").default.set("cli.package", require(path.join(cliRoot, "package.json")));
  const scopes = cli("authentication/constants/scopes").default;
  cli("command_needs/auth").default([scopes.appsail_update]);
  const AppSail = cli("endpoints/lib/appsail").default;
  const api = new AppSail(project.id, { env: env.name, envId: env.id, log: { skipReqBody: true }, printError: false });

  const apps = await api.getAllAppsails();
  console.log(JSON.stringify({ environment: env.name, apps: apps.map((a) => ({ id: a.id, name: a.name, url: a.url, keys: Object.keys(a.configuration?.environment?.variables || {}) })) }, null, 2));
  if (!apply) return;

  const fastify = apps.find((a) => a.name === "project-mcp-fastify");
  const fastapi = apps.find((a) => a.name === "project-mcp-fastapi");
  if (!fastify || !fastapi) throw new Error("Deploy both project-mcp-fastify and project-mcp-fastapi first.");

  const src = parseEnv(fs.readFileSync(path.join(root, "fastify-backend/.env"), "utf8"));
  const fastApiEnvPath = path.join(root, "microservices/fastapi-microservice/.env");
  const fastApiSrc = fs.existsSync(fastApiEnvPath) ? parseEnv(fs.readFileSync(fastApiEnvPath, "utf8")) : {};
  for (const k of ["DATABASE_URL", "REDIS_URL", "GOOGLE_CLIENT_ID", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"]) {
    if (!src[k]) throw new Error(`Missing required env key in fastify-backend/.env: ${k}`);
  }
  const fastapiOrigin = new URL(fastapi.url).origin;
  const secret = src.INTERNAL_SERVICE_SECRET || "dev-internal-secret-change-in-production";

  await api.updateConfig(fastapi.id, {
    ...(fastapi.configuration?.environment?.variables || {}),
    SERVICE_NAME: "fastapi-microservice",
    ENVIRONMENT: "production",
    LLM_PROVIDER: fastApiSrc.LLM_PROVIDER || "krutrim",
    LLM_MODEL: fastApiSrc.LLM_MODEL || "gpt-oss-120b",
    ...(fastApiSrc.KRUTRIM_API_KEY ? { KRUTRIM_API_KEY: fastApiSrc.KRUTRIM_API_KEY } : {}),
    ...(fastApiSrc.ASTRA_DB_API_ENDPOINT && fastApiSrc.ASTRA_DB_APPLICATION_TOKEN ? {
      ASTRA_DB_API_ENDPOINT: fastApiSrc.ASTRA_DB_API_ENDPOINT,
      ASTRA_DB_APPLICATION_TOKEN: fastApiSrc.ASTRA_DB_APPLICATION_TOKEN,
      ASTRA_DB_KEYSPACE: fastApiSrc.ASTRA_DB_KEYSPACE || "project_mcp_logs",
    } : {}),
    INTERNAL_SERVICE_SECRET: secret,
    LOG_LEVEL: "info",
    VOICE_PROVIDER: fastApiSrc.VOICE_PROVIDER === "elevenlabs" ? "elevenlabs" : "deepgram",
    ...(fastApiSrc.DEEPGRAM_API_KEY?.trim() ? { DEEPGRAM_API_KEY: fastApiSrc.DEEPGRAM_API_KEY.trim() } : {}),
    ...(fastApiSrc.ELEVENLABS_API_KEY?.trim() ? { ELEVENLABS_API_KEY: fastApiSrc.ELEVENLABS_API_KEY.trim() } : {}),
    VOICE_MATCH_THRESHOLD: fastApiSrc.VOICE_MATCH_THRESHOLD?.trim() || "0.72",
  });
  await api.updateConfig(fastify.id, {
    ...(fastify.configuration?.environment?.variables || {}),
    NODE_ENV: "production",
    FRONTEND_ORIGIN: src.FRONTEND_ORIGIN2 && !src.FRONTEND_ORIGIN2.includes("localhost") ? src.FRONTEND_ORIGIN2 : "https://tokenlessai.vidorahub.in",
    FRONTEND_ORIGIN2: src.FRONTEND_ORIGIN2 && !src.FRONTEND_ORIGIN2.includes("localhost") ? src.FRONTEND_ORIGIN2 : "https://tokenlessai.vidorahub.in",
    DATABASE_URL: src.DATABASE_URL,
    REDIS_URL: src.REDIS_URL,
    GOOGLE_CLIENT_ID: src.GOOGLE_CLIENT_ID,
    ...(src.TELEGRAM_GATEWAY_TOKEN?.trim() ? { TELEGRAM_GATEWAY_TOKEN: src.TELEGRAM_GATEWAY_TOKEN.trim() } : {}),
    TELEGRAM_GATEWAY_BASE_URL: src.TELEGRAM_GATEWAY_BASE_URL?.trim() || "https://gatewayapi.telegram.org",
    TELEGRAM_OTP_TTL_SECONDS: src.TELEGRAM_OTP_TTL_SECONDS?.trim() || "300",
    ...(src.BLOOM_USERS_KEY?.trim() ? { BLOOM_USERS_KEY: src.BLOOM_USERS_KEY.trim() } : {}),
    JWT_ACCESS_SECRET: src.JWT_ACCESS_SECRET,
    JWT_REFRESH_SECRET: src.JWT_REFRESH_SECRET,
    FASTAPI_URL: fastapiOrigin,
    GO_LOG_URL: src.GO_LOG_URL || "http://localhost:8080",
    INTERNAL_SERVICE_SECRET: secret,
  });
  console.log("Updated AppSail runtime variables for project-mcp-fastapi and project-mcp-fastify (values omitted).");
}

main().catch((err) => {
  console.error("AppSail config failed:", err.message || err);
  process.exitCode = 1;
});
