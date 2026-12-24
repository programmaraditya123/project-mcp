import dotenv from "dotenv";
import { buildApp } from "./app.js";

dotenv.config();

const DEFAULT_PORT = 4000;
const SHUTDOWN_TIMEOUT_MS = 10_000;

/** Resolve listening port preferring Zoho Catalyst AppSail port over PORT. */
export function resolveListenPort(env: NodeJS.ProcessEnv = process.env): number {
  const rawPort = env.X_ZOHO_CATALYST_LISTEN_PORT || env.PORT || String(DEFAULT_PORT);
  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid listening port: ${rawPort}`);
  }
  return parsed;
}

/** Boot Fastify server and attach graceful shutdown signal handlers. */
async function startServer(): Promise<void> {
  const port = resolveListenPort();
  const environment = process.env.NODE_ENV || "development";
  const app = await buildApp({ environment });
  let isClosing = false;

  const shutdown = async (signal: string): Promise<void> => {
    if (isClosing) return;
    isClosing = true;
    app.log.info({ signal }, "Shutting down fastify-backend gracefully");

    const forceTimer = setTimeout(() => {
      app.log.error("Graceful shutdown timed out; forcing exit");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceTimer.unref();

    try {
      await app.close();
      clearTimeout(forceTimer);
      process.exit(0);
    } catch (err) {
      app.log.error({ err }, "Error during graceful shutdown");
      process.exit(1);
    }
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  try {
    await app.listen({ port, host: "0.0.0.0" });
    app.log.info({ port, environment }, "fastify-backend ready");
  } catch (err) {
    app.log.error({ err }, "Failed to start fastify-backend");
    process.exit(1);
  }
}

void startServer();
