/**
 * OLHO Ingestion — checksum mirror (ESM) for the Node test harness.
 * Canonical logic lives in checksum.ts; this file must stay byte-equivalent.
 */
import crypto from 'node:crypto';

export function sha256HexBytes(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

export function sha256HexText(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

export function dedupKey({ organizationId, farmId, source, checksum }) {
  return [organizationId, farmId, source, checksum].join('|');
}
