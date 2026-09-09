import 'server-only';

/**
 * M2 rate limiting: fixed-window counters, in-memory per instance.
 *
 * Chosen limits (documented, non-arbitrary):
 * - Per-endpoint intake: 60 req/min — farms send a few docs/day; the headroom
 *   exists for n8n multi-attachment loops (1 req/attachment, cap 20/email).
 * - Auth failures per IP: 10/min — brute-force backstop; legitimate automation
 *   never fails auth repeatedly.
 * - Global intake backstop: 300/min per instance — flood protection.
 *
 * Multi-instance deployments should move this to Redis; the interface
 * (check/consume returning retryAfterSec) is already shaped for that.
 */
export interface RateLimitRule {
  windowMs: number;
  maxHits: number;
}

export const INTAKE_PER_ENDPOINT: RateLimitRule = { windowMs: 60_000, maxHits: 60 };
export const AUTH_FAIL_PER_IP: RateLimitRule = { windowMs: 60_000, maxHits: 10 };
export const INTAKE_GLOBAL: RateLimitRule = { windowMs: 60_000, maxHits: 300 };

interface Bucket {
  windowStart: number;
  hits: number;
}

export class MemoryRateLimiter {
  private buckets = new Map<string, Bucket>();

  consume(
    key: string,
    rule: RateLimitRule,
    nowMs: number = Date.now()
  ): { allowed: true } | { allowed: false; retryAfterSec: number } {
    const current = this.buckets.get(key);
    if (!current || nowMs - current.windowStart >= rule.windowMs) {
      this.buckets.set(key, { windowStart: nowMs, hits: 1 });
      return { allowed: true };
    }
    if (current.hits < rule.maxHits) {
      current.hits += 1;
      return { allowed: true };
    }
    const retryAfterSec = Math.max(
      1,
      Math.ceil((current.windowStart + rule.windowMs - nowMs) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }

  /** Test/maintenance hook. */
  reset(key: string): void {
    this.buckets.delete(key);
  }
}

/** Process-wide intake limiter (routes share one instance per module). */
export const intakeLimiter = new MemoryRateLimiter();
export const authFailLimiter = new MemoryRateLimiter();
