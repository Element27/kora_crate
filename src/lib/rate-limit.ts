export interface RateLimitConfig {
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * NFR-4 rate limit presets.
 */
export const RATE_LIMITS = {
  auth: { limit: 15, windowSeconds: 900 },
  claim: { limit: 30, windowSeconds: 3600 },
  download: { limit: 20, windowSeconds: 3600 }, // Max 20 download URL requests/user/hour
} as const satisfies Record<string, RateLimitConfig>;

const memoryStore = new Map<string, { count: number; resetAt: number }>();

/**
 * Sliding/fixed-window rate limiter.
 * Uses Upstash Redis REST API when `UPSTASH_REDIS_REST_URL` and
 * `UPSTASH_REDIS_REST_TOKEN` are configured, with an in-memory fallback for local dev.
 */
export async function checkRateLimit(
  key: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/+$/, "");
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken) {
    const windowKey = `ratelimit:${key}`;
    const res = await fetch(`${redisUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", windowKey],
        ["EXPIRE", windowKey, config.windowSeconds, "NX"],
        ["TTL", windowKey],
      ]),
    });

    if (res.ok) {
      const data = (await res.json()) as Array<{ result: number }>;
      const count = Number(data[0]?.result ?? 1);
      const ttl = Math.max(Number(data[2]?.result ?? config.windowSeconds), 1);
      return {
        allowed: count <= config.limit,
        remaining: Math.max(config.limit - count, 0),
        resetAt: Date.now() + ttl * 1000,
      };
    }
  }

  // In-memory fallback for single-instance / local development
  const now = Date.now();
  const existing = memoryStore.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + config.windowSeconds * 1000;
    memoryStore.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(config.limit - 1, 0),
      resetAt,
    };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= config.limit,
    remaining: Math.max(config.limit - existing.count, 0),
    resetAt: existing.resetAt,
  };
}
