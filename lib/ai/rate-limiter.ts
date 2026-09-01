/**
 * OLHO Gestão Rural — In-Memory Sliding Window Rate Limiter
 * Scope: Protects server-side AI routes (OpenAI Copilot Agro) from abuse.
 * Policy: 20 requests per 60-second window per user/tenant context.
 */

interface RateLimitRecord {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetMs: number;
  limit: number;
}

export class InMemoryRateLimiter {
  private cache: Map<string, RateLimitRecord> = new Map();
  private maxRequests: number;
  private windowMs: number;
  private lastCleanup: number;

  constructor(maxRequests = 20, windowMs = 60 * 1000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.lastCleanup = Date.now();
  }

  /**
   * Checks if an identifier (user ID or organization ID) is allowed to perform an action.
   * Slides the time window and records timestamp if within limits.
   */
  public check(identifier: string, now = Date.now()): RateLimitResult {
    this.periodicCleanup(now);

    const record = this.cache.get(identifier) || { timestamps: [] };

    // Prune timestamps older than the sliding window
    const validTimestamps = record.timestamps.filter((ts) => now - ts < this.windowMs);

    if (validTimestamps.length >= this.maxRequests) {
      const oldest = validTimestamps[0];
      const resetMs = Math.max(0, oldest + this.windowMs - now);
      return {
        allowed: false,
        remaining: 0,
        resetMs,
        limit: this.maxRequests,
      };
    }

    // Register current request timestamp
    validTimestamps.push(now);
    this.cache.set(identifier, { timestamps: validTimestamps });

    return {
      allowed: true,
      remaining: this.maxRequests - validTimestamps.length,
      resetMs: this.windowMs,
      limit: this.maxRequests,
    };
  }

  /**
   * Resets rate limit for a specific identifier (useful for testing and admin resets).
   */
  public reset(identifier: string): void {
    this.cache.delete(identifier);
  }

  /**
   * Clears the entire rate limit cache.
   */
  public clear(): void {
    this.cache.clear();
  }

  /**
   * Performs housekeeping to prevent memory leak from stale identifiers.
   */
  private periodicCleanup(now: number): void {
    if (now - this.lastCleanup > this.windowMs * 2) {
      for (const [key, value] of this.cache.entries()) {
        const active = value.timestamps.filter((ts) => now - ts < this.windowMs);
        if (active.length === 0) {
          this.cache.delete(key);
        } else {
          this.cache.set(key, { timestamps: active });
        }
      }
      this.lastCleanup = now;
    }
  }
}

/**
 * Singleton rate limiter for Copilot Agro route (20 requests per minute).
 */
export const copilotRateLimiter = new InMemoryRateLimiter(20, 60 * 1000);
