/**
 * OLHO Ingestion — rate-limit mirror (ESM) for the Node test harness.
 * Canonical logic lives in rate-limit.ts.
 */

export const INTAKE_PER_ENDPOINT = { windowMs: 60_000, maxHits: 60 };
export const AUTH_FAIL_PER_IP = { windowMs: 60_000, maxHits: 10 };
export const INTAKE_GLOBAL = { windowMs: 60_000, maxHits: 300 };

export class MemoryRateLimiter {
  constructor() {
    this.buckets = new Map();
  }

  consume(key, rule, nowMs = Date.now()) {
    const current = this.buckets.get(key);
    if (!current || nowMs - current.windowStart >= rule.windowMs) {
      this.buckets.set(key, { windowStart: nowMs, hits: 1 });
      return { allowed: true };
    }
    if (current.hits < rule.maxHits) {
      current.hits += 1;
      return { allowed: true };
    }
    const retryAfterSec = Math.max(1, Math.ceil((current.windowStart + rule.windowMs - nowMs) / 1000));
    return { allowed: false, retryAfterSec };
  }

  reset(key) {
    this.buckets.delete(key);
  }
}

export const intakeLimiter = new MemoryRateLimiter();
export const authFailLimiter = new MemoryRateLimiter();
