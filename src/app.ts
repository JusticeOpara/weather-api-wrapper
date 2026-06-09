import express from "express";
import { requestLogger, cacheHeader } from "./middleware/logger.middleware";
import weatherRoutes from "./routes/weather.routes";
import type { ApiErrorResponse } from "./types/weather";

const app = express();

// ── Global middleware ─────────────────────────────────────────────────────────
app.use(express.json());
app.use(requestLogger);
app.use(cacheHeader);

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/weather", weatherRoutes);

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ── 404 fallback ──────────────────────────────────────────────────────────────
app.use((_req, res: express.Response<ApiErrorResponse>) => {
  res.status(404).json({
    success: false,
    error: { message: "Route not found.", code: "NOT_FOUND" },
  });
});

export default app;
