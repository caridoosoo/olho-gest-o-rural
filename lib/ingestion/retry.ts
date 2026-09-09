import 'server-only';
import crypto from 'node:crypto';

/**
 * M2 retry + email-identity helpers.
 *
 * Transient (safe to retry with a FRESH request): timeouts, 429/5xx-class
 * resource pressure, temporary storage/DB pressure. The n8n workflow retries
 * ONLY these; every retry reuses a stable source_identifier so it collapses
 * into `duplicate` instead of double-importing.
 *
 * Permanent (retrying is pointless or harmful): validation, auth, duplicates,
 * malformed structure, oversized payloads.
 */
const TRANSIENT_CODES = new Set([
  'TIMEOUT',
  'RATE_LIMITED',
  'STORAGE_TRANSIENT',
  'DB_TRANSIENT',
  'UPSTREAM_UNAVAILABLE',
  'STALE_TIMESTAMP',
]);

export type RetryClass = 'transient' | 'permanent';

export function classifyRetry(code: string): RetryClass {
  return TRANSIENT_CODES.has(code) ? 'transient' : 'permanent';
}

/** HTTP statuses the n8n workflow may retry (with backoff + fresh timestamp). */
export function isRetryableHttpStatus(status: number): boolean {
  return status === 408 || status === 429 || (status >= 500 && status <= 599);
}

/** Freshness window for X-Sent-At (epoch seconds). ±10 min: NTP-tolerant. */
export const SENDER_TIMESTAMP_WINDOW_SEC = 600;

export function checkSenderTimestamp(
  header: string | null,
  nowMs: number = Date.now()
): { ok: true } | { ok: false; error: 'MISSING_TIMESTAMP' | 'STALE_TIMESTAMP' } {
  if (!header) return { ok: false, error: 'MISSING_TIMESTAMP' };
  const sec = Number(header.trim());
  if (!Number.isFinite(sec) || sec <= 0) return { ok: false, error: 'STALE_TIMESTAMP' };
  if (Math.abs(nowMs - sec * 1000) > SENDER_TIMESTAMP_WINDOW_SEC * 1000) {
    return { ok: false, error: 'STALE_TIMESTAMP' };
  }
  return { ok: true };
}

export interface EmailEnvelope {
  sender: string | null;
  recipient: string | null;
  subject: string | null;
  sentAt: string | null;
  messageId: string;
  attachmentId: string;
  attachmentCount: number;
}

const clean = (value: unknown, max: number): string | null => {
  if (typeof value !== 'string') return null;
  // Strip control chars (header-injection safe); body is NEVER accepted.
  const stripped = value.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!stripped) return null;
  return stripped.slice(0, max);
};

/** Sanitized email envelope for source_metadata. Bodies are never stored. */
export function sanitizeEmailEnvelope(raw: {
  sender?: unknown;
  recipient?: unknown;
  subject?: unknown;
  sentAt?: unknown;
  messageId?: unknown;
  attachmentId?: unknown;
  attachmentCount?: unknown;
}): EmailEnvelope | null {
  const messageId = clean(raw.messageId, 200);
  const attachmentId = clean(raw.attachmentId, 200);
  if (!messageId || !attachmentId) return null;
  const count =
    typeof raw.attachmentCount === 'number' && Number.isFinite(raw.attachmentCount)
      ? Math.max(1, Math.min(20, Math.floor(raw.attachmentCount)))
      : 1;
  return {
    sender: clean(raw.sender, 200),
    recipient: clean(raw.recipient, 200),
    subject: clean(raw.subject, 200),
    sentAt: clean(raw.sentAt, 40),
    messageId,
    attachmentId,
    attachmentCount: count,
  };
}

/**
 * Stable source_identifier for automated intake.
 * Short IDs stay readable (`email:<mid>:<aid>`); overlong ones hash
 * deterministically so the UNIQUE index never sees >200 chars.
 */
export function emailSourceIdentifier(messageId: string, attachmentId: string): string {
  const readable = `email:${messageId}:${attachmentId}`;
  if (readable.length <= 180) return readable;
  const digest = crypto.createHash('sha256').update(readable, 'utf8').digest('hex');
  return `email:${digest}`;
}

export function n8nSourceIdentifier(executionId: string, filename: string): string {
  const readable = `n8n:${executionId}:${filename}`;
  if (readable.length <= 180) return readable;
  const digest = crypto.createHash('sha256').update(readable, 'utf8').digest('hex');
  return `n8n:${digest}`;
}
