import dotenv from "dotenv";

dotenv.config();

const requireEnv = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

export const config = {
  server: {
    port: parseInt(process.env.PORT ?? "3000", 10),
    nodeEnv: process.env.NODE_ENV ?? "development",
  },
  weather: {
    apiKey: requireEnv("WEATHER_API_KEY"),
    baseUrl:
      process.env.WEATHER_API_BASE_URL ??
      "https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline",
  },
  redis: {
    host: process.env.REDIS_HOST ?? "127.0.0.1",
    port: parseInt(process.env.REDIS_PORT ?? "6379", 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  cache: {
    ttlSeconds: parseInt(process.env.CACHE_TTL_SECONDS ?? "43200", 10),
  },
};
