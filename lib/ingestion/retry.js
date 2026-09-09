/**
 * OLHO Ingestion — retry mirror (CJS) for the Node test harness.
 * Canonical logic lives in retry.ts.
 * CJS de propósito: ver lib/constants/categories.js.
 */
const crypto = require('node:crypto');

const TRANSIENT_CODES = new Set([
  'TIMEOUT',
  'RATE_LIMITED',
  'STORAGE_TRANSIENT',
  'DB_TRANSIENT',
  'UPSTREAM_UNAVAILABLE',
  'STALE_TIMESTAMP',
]);

function classifyRetry(code) {
  return TRANSIENT_CODES.has(code) ? 'transient' : 'permanent';
}

function isRetryableHttpStatus(status) {
  return status === 408 || status === 429 || (status >= 500 && status <= 599);
}

const SENDER_TIMESTAMP_WINDOW_SEC = 600;

function checkSenderTimestamp(header, nowMs = Date.now()) {
  if (!header) return { ok: false, error: 'MISSING_TIMESTAMP' };
  const sec = Number(String(header).trim());
  if (!Number.isFinite(sec) || sec <= 0) return { ok: false, error: 'STALE_TIMESTAMP' };
  if (Math.abs(nowMs - sec * 1000) > SENDER_TIMESTAMP_WINDOW_SEC * 1000) {
    return { ok: false, error: 'STALE_TIMESTAMP' };
  }
  return { ok: true };
}

const clean = (value, max) => {
  if (typeof value !== 'string') return null;
  const stripped = value.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!stripped) return null;
  return stripped.slice(0, max);
};

function sanitizeEmailEnvelope(raw) {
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

function emailSourceIdentifier(messageId, attachmentId) {
  const readable = `email:${messageId}:${attachmentId}`;
  if (readable.length <= 180) return readable;
  const digest = crypto.createHash('sha256').update(readable, 'utf8').digest('hex');
  return `email:${digest}`;
}

function n8nSourceIdentifier(executionId, filename) {
  const readable = `n8n:${executionId}:${filename}`;
  if (readable.length <= 180) return readable;
  const digest = crypto.createHash('sha256').update(readable, 'utf8').digest('hex');
  return `n8n:${digest}`;
}

module.exports = {
  classifyRetry,
  isRetryableHttpStatus,
  SENDER_TIMESTAMP_WINDOW_SEC,
  checkSenderTimestamp,
  sanitizeEmailEnvelope,
  emailSourceIdentifier,
  n8nSourceIdentifier,
};
