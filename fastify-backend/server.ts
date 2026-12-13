import { buildApp } from "./app.js";
import { getEnv } from "./config/env.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

/** Boot Fastify server and attach graceful shutdown handlers. */
async function startServer(): Promise<void> {
  const env = getEnv();
  const app = await buildApp({ env });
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
    await app.listen({ port: env.PORT, host: "0.0.0.0" });
    app.log.info({ port: env.PORT, env: env.NODE_ENV }, "fastify-backend ready");
  } catch (err) {
    app.log.error({ err }, "Failed to start fastify-backend");
    process.exit(1);
  }
}

void startServer();
