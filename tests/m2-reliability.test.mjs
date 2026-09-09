/**
 * M2 — reliability: classificação transitório/permanente, janela de timestamp,
 * rate limiting, storage path com escopo de tenant e falha transitória.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  checkSenderTimestamp,
  classifyRetry,
  isRetryableHttpStatus,
  SENDER_TIMESTAMP_WINDOW_SEC,
} from '../lib/ingestion/retry.js';
import {
  AUTH_FAIL_PER_IP,
  INTAKE_GLOBAL,
  INTAKE_PER_ENDPOINT,
  MemoryRateLimiter,
} from '../lib/ingestion/rate-limit.js';
import { buildOriginalPath, persistOriginal, INGESTION_BUCKET } from '../lib/ingestion/storage.js';

test('M2 reliability', () => {
  // ---- retry classification ----
  for (const code of ['TIMEOUT', 'RATE_LIMITED', 'STORAGE_TRANSIENT', 'DB_TRANSIENT', 'UPSTREAM_UNAVAILABLE', 'STALE_TIMESTAMP']) {
    assert.equal(classifyRetry(code), 'transient', code);
  }
  for (const code of ['INVALID_PAYLOAD', 'INVALID_CREDENTIALS', 'TENANT_MISMATCH', 'XML_XXE_BLOCKED', 'FILE_TOO_LARGE', 'EXTENSION_NOT_SUPPORTED', 'DUPLICATE']) {
    assert.equal(classifyRetry(code), 'permanent', code);
  }
  assert.equal(isRetryableHttpStatus(408), true);
  assert.equal(isRetryableHttpStatus(429), true);
  assert.equal(isRetryableHttpStatus(500), true);
  assert.equal(isRetryableHttpStatus(503), true);
  assert.equal(isRetryableHttpStatus(200), false);
  assert.equal(isRetryableHttpStatus(400), false);
  assert.equal(isRetryableHttpStatus(401), false);
  assert.equal(isRetryableHttpStatus(403), false);
  assert.equal(isRetryableHttpStatus(422), false);

  // ---- sender timestamp window ----
  const now = Date.now();
  const sec = (ms) => String(Math.floor(ms / 1000));
  assert.deepEqual(checkSenderTimestamp(sec(now), now), { ok: true });
  assert.deepEqual(checkSenderTimestamp(sec(now - (SENDER_TIMESTAMP_WINDOW_SEC - 10) * 1000), now), { ok: true });
  assert.deepEqual(checkSenderTimestamp(sec(now - (SENDER_TIMESTAMP_WINDOW_SEC + 60) * 1000), now), {
    ok: false,
    error: 'STALE_TIMESTAMP',
  });
  assert.deepEqual(checkSenderTimestamp(sec(now + 3600_000), now), { ok: false, error: 'STALE_TIMESTAMP' });
  assert.deepEqual(checkSenderTimestamp(null, now), { ok: false, error: 'MISSING_TIMESTAMP' });
  assert.deepEqual(checkSenderTimestamp('abc', now), { ok: false, error: 'STALE_TIMESTAMP' });

  // ---- rate limiter: permite, barra rajada, reabre na janela, retryAfter ----
  const rl = new MemoryRateLimiter();
  const rule = { windowMs: 60_000, maxHits: 3 };
  const t0 = 1_000_000;
  assert.equal(rl.consume('k', rule, t0).allowed, true);
  assert.equal(rl.consume('k', rule, t0).allowed, true);
  assert.equal(rl.consume('k', rule, t0).allowed, true);
  const blocked = rl.consume('k', rule, t0);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1 && blocked.retryAfterSec <= 60);
  assert.equal(rl.consume('k', rule, t0 + 60_001).allowed, true);
  // chaves isoladas
  assert.equal(rl.consume('other', rule, t0).allowed, true);
  // limites reais sãos
  assert.ok(INTAKE_PER_ENDPOINT.maxHits === 60 && INTAKE_GLOBAL.maxHits === 300 && AUTH_FAIL_PER_IP.maxHits === 10);

  // ---- storage path: escopo por tenant, sem traversal, sem URL pública ----
  assert.equal(INGESTION_BUCKET, 'ingestion-originals');
  const p = buildOriginalPath({ organizationId: 'org-1', farmId: 'farm-1', jobId: 'job-1', filename: 'nota fiscal.xml' });
  assert.equal(p, 'org/org-1/farm/farm-1/job-1/nota fiscal.xml');
  assert.ok(!p.includes('..') && !p.startsWith('http'));
  const evil = buildOriginalPath({ organizationId: 'o', farmId: 'f', jobId: 'j', filename: '../../x.csv' });
  assert.ok(!evil.includes('../') && !evil.includes('..\\'));

  // ---- storage failure é transitória e nunca perde o job ----
  const failingAdmin = { storage: { from: () => ({ upload: async () => ({ error: { message: 'boom' } }) }) } };
  return persistOriginal(failingAdmin, p, new Uint8Array([1]), 'text/csv').then((r) => {
    assert.equal(r.ok, false);
    assert.equal(classifyRetry('STORAGE_TRANSIENT'), 'transient');
  });
});
