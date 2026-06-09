import app from "./app";
import { config } from "./config";
import { cacheService } from "./services/cache.service";

const bootstrap = async (): Promise<void> => {
  // Connect to Redis (non-fatal — app works without cache)
  try {
    await cacheService.connect();
  } catch (err) {
    console.warn(
      "[Startup] Redis unavailable — running without cache. Reason:",
      (err as Error).message
    );
  }

  const server = app.listen(config.server.port, () => {
    console.log(
      `[Server] Running in ${config.server.nodeEnv} mode on port ${config.server.port}`
    );
    console.log(`[Server] Health check: http://localhost:${config.server.port}/health`);
    console.log(`[Cache]  TTL: ${config.cache.ttlSeconds}s (${config.cache.ttlSeconds / 3600}h)`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`\n[Server] ${signal} received — shutting down gracefully...`);
    server.close(async () => {
      await cacheService.disconnect();
      console.log("[Server] Closed.");
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

bootstrap().catch((err) => {
  console.error("[Startup] Fatal error:", err);
  process.exit(1);
});
