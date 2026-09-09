import 'server-only';
import crypto from 'node:crypto';

/**
 * M2 automated-intake authentication: opaque per-endpoint Bearer tokens.
 *
 * - Token format: `ing_` + 40 hex chars (20 random bytes). Standard opaque
 *   Bearer — no home-grown crypto; identity + lookup, secrecy via entropy.
 * - Stored: `token_prefix` (first 12 chars, indexed lookup) + `token_hash`
 *   (SHA-256 hex). Plaintext is returned ONCE at create/rotate, never stored,
 *   never logged.
 * - Lookup THEN constant-time compare (crypto.timingSafeEqual).
 * - Lifecycle: enabled flag (revoke), expires_at (expiry), failure_count.
 */
export const ENDPOINT_TOKEN_PREFIX_LEN = 12;

export function generateEndpointToken(): { token: string; prefix: string; hash: string } {
  const token = `ing_${crypto.randomBytes(20).toString('hex')}`;
  return { token, prefix: tokenPrefix(token), hash: hashToken(token) };
}

export function tokenPrefix(token: string): string {
  return token.slice(0, ENDPOINT_TOKEN_PREFIX_LEN);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

export function parseBearerToken(header: string | null): string | null {
  if (!header) return null;
  const m = /^Bearer ([A-Za-z0-9_.-]+)$/.exec(header.trim());
  return m ? m[1] : null;
}

export function verifyTokenHash(candidate: string, expectedHash: string): boolean {
  const a = Buffer.from(candidate, 'utf8');
  const h = crypto.createHash('sha256').update(a).digest();
  let expected: Buffer;
  try {
    expected = Buffer.from(expectedHash, 'hex');
  } catch {
    return false;
  }
  if (h.length !== expected.length) return false;
  return crypto.timingSafeEqual(h, expected);
}

export function isTokenExpired(expiresAt: string | null, nowMs: number = Date.now()): boolean {
  if (!expiresAt) return false;
  const t = Date.parse(expiresAt);
  if (Number.isNaN(t)) return true;
  return nowMs >= t;
}

/** Unguessable inbound local-part: 16 lowercase hex chars (8 random bytes). */
export function generateInboundLocalPart(): string {
  return crypto.randomBytes(8).toString('hex');
}

export type EndpointAuthFailure =
  | 'MISSING_CREDENTIALS'
  | 'MALFORMED_TOKEN'
  | 'UNKNOWN_ENDPOINT'
  | 'INVALID_CREDENTIALS'
  | 'ENDPOINT_DISABLED'
  | 'TOKEN_EXPIRED';

export interface EndpointRow {
  id: string;
  organization_id: string;
  farm_id: string;
  channel: string;
  token_hash: string;
  enabled: boolean;
  expires_at: string | null;
  failure_count?: number;
}

/**
 * Pure decision step once the endpoint row is loaded by token_prefix.
 * DB lookup itself stays in the route (needs the client).
 */
export function decideEndpointAuth(
  row: EndpointRow | null,
  candidateToken: string | null,
  nowMs: number = Date.now()
): { ok: true; endpoint: EndpointRow } | { ok: false; error: EndpointAuthFailure } {
  if (!candidateToken) return { ok: false, error: 'MISSING_CREDENTIALS' };
  if (!row) return { ok: false, error: 'UNKNOWN_ENDPOINT' };
  if (!row.enabled) return { ok: false, error: 'ENDPOINT_DISABLED' };
  if (isTokenExpired(row.expires_at, nowMs)) return { ok: false, error: 'TOKEN_EXPIRED' };
  if (!verifyTokenHash(candidateToken, row.token_hash)) {
    return { ok: false, error: 'INVALID_CREDENTIALS' };
  }
  return { ok: true, endpoint: row };
}
