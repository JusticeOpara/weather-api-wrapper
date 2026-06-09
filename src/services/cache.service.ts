import { createClient, RedisClientType } from "redis";
import { config } from "../config";

class CacheService {
  private client: RedisClientType;
  private connected = false;

  constructor() {
    this.client = createClient({
      socket: {
        host: config.redis.host,
        port: config.redis.port,
      },
      ...(config.redis.password && { password: config.redis.password }),
    });

    this.client.on("error", (err) => {
      console.error("[Redis] Client error:", err.message);
      this.connected = false;
    });

    this.client.on("connect", () => {
      console.log("[Redis] Connected successfully");
      this.connected = true;
    });

    this.client.on("end", () => {
      console.warn("[Redis] Connection closed");
      this.connected = false;
    });
  }

  async connect(): Promise<void> {
    if (!this.connected) {
      await this.client.connect();
    }
  }

  async disconnect(): Promise<void> {
    if (this.connected) {
      await this.client.disconnect();
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  /**
   * Get a cached value by key.
   * Returns null if the key doesn't exist or Redis is unavailable.
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.connected) return null;

    try {
      const value = await this.client.get(key);
      if (!value) return null;
      return JSON.parse(value) as T;
    } catch (err) {
      console.error(`[Redis] GET error for key "${key}":`, err);
      return null;
    }
  }

  /**
   * Store a value with an optional TTL (defaults to config value).
   * Silently skips if Redis is unavailable.
   */
  async set<T>(
    key: string,
    value: T,
    ttlSeconds: number = config.cache.ttlSeconds
  ): Promise<void> {
    if (!this.connected) return;

    try {
      await this.client.set(key, JSON.stringify(value), { EX: ttlSeconds });
    } catch (err) {
      console.error(`[Redis] SET error for key "${key}":`, err);
    }
  }

  /**
   * Delete a key from the cache.
   */
  async del(key: string): Promise<void> {
    if (!this.connected) return;

    try {
      await this.client.del(key);
    } catch (err) {
      console.error(`[Redis] DEL error for key "${key}":`, err);
    }
  }

  /**
   * Returns remaining TTL for a key in seconds. -1 = no expiry, -2 = not found.
   */
  async ttl(key: string): Promise<number> {
    if (!this.connected) return -2;

    try {
      return await this.client.ttl(key);
    } catch {
      return -2;
    }
  }
}

// Export a singleton instance
export const cacheService = new CacheService();
