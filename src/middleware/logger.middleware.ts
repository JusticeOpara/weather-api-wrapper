import type { Request, Response, NextFunction } from "express";

/**
 * Simple request logger — logs method, path, status, and response time.
 */
export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    const cached = res.getHeader("X-Cache");
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.path} → ${res.statusCode} (${duration}ms)${cached ? ` [${cached}]` : ""}`
    );
  });

  next();
};

/**
 * Attaches cache status header so clients can see if the response was cached.
 * The controller sets res.locals.cached after the service call.
 */
export const cacheHeader = (
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  const originalJson = res.json.bind(res);

  res.json = (body: unknown) => {
    if (body && typeof body === "object" && "cached" in body) {
      res.setHeader("X-Cache", (body as { cached: boolean }).cached ? "HIT" : "MISS");
    }
    return originalJson(body);
  };

  next();
};
