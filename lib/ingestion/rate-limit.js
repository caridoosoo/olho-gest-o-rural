/**
 * OLHO Ingestion — rate-limit mirror (CJS) for the Node test harness.
 * Canonical logic lives in rate-limit.ts.
 * CJS de propósito: ver lib/constants/categories.js.
 */

const INTAKE_PER_ENDPOINT = { windowMs: 60_000, maxHits: 60 };
const AUTH_FAIL_PER_IP = { windowMs: 60_000, maxHits: 10 };
const INTAKE_GLOBAL = { windowMs: 60_000, maxHits: 300 };

class MemoryRateLimiter {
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

const intakeLimiter = new MemoryRateLimiter();
const authFailLimiter = new MemoryRateLimiter();

module.exports = { INTAKE_PER_ENDPOINT, AUTH_FAIL_PER_IP, INTAKE_GLOBAL, MemoryRateLimiter, intakeLimiter, authFailLimiter };
