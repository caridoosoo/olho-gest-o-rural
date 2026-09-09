/**
 * OLHO Ingestion — endpoint-auth mirror (ESM) for the Node test harness.
 * Canonical logic lives in endpoint-auth.ts.
 */
import crypto from 'node:crypto';

export const ENDPOINT_TOKEN_PREFIX_LEN = 12;

export function generateEndpointToken() {
  const token = `ing_${crypto.randomBytes(20).toString('hex')}`;
  return { token, prefix: tokenPrefix(token), hash: hashToken(token) };
}

export function tokenPrefix(token) {
  return token.slice(0, ENDPOINT_TOKEN_PREFIX_LEN);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

export function parseBearerToken(header) {
  if (!header) return null;
  const m = /^Bearer ([A-Za-z0-9_.-]+)$/.exec(header.trim());
  return m ? m[1] : null;
}

export function verifyTokenHash(candidate, expectedHash) {
  const a = Buffer.from(candidate, 'utf8');
  const h = crypto.createHash('sha256').update(a).digest();
  let expected;
  try {
    expected = Buffer.from(expectedHash, 'hex');
  } catch {
    return false;
  }
  if (h.length !== expected.length) return false;
  return crypto.timingSafeEqual(h, expected);
}

export function isTokenExpired(expiresAt, nowMs = Date.now()) {
  if (!expiresAt) return false;
  const t = Date.parse(expiresAt);
  if (Number.isNaN(t)) return true;
  return nowMs >= t;
}

export function generateInboundLocalPart() {
  return crypto.randomBytes(8).toString('hex');
}

export function decideEndpointAuth(row, candidateToken, nowMs = Date.now()) {
  if (!candidateToken) return { ok: false, error: 'MISSING_CREDENTIALS' };
  if (!row) return { ok: false, error: 'UNKNOWN_ENDPOINT' };
  if (!row.enabled) return { ok: false, error: 'ENDPOINT_DISABLED' };
  if (isTokenExpired(row.expires_at, nowMs)) return { ok: false, error: 'TOKEN_EXPIRED' };
  if (!verifyTokenHash(candidateToken, row.token_hash)) {
    return { ok: false, error: 'INVALID_CREDENTIALS' };
  }
  return { ok: true, endpoint: row };
}
