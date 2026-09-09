import 'server-only';
import crypto from 'node:crypto';

/** SHA-256 hex of raw bytes. Single canonical hash for the whole pipeline. */
export function sha256HexBytes(bytes: Uint8Array): string {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

export function sha256HexText(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

/**
 * Idempotency key: same bytes + same tenant scope + same origin => duplicate.
 * Filenames are deliberately EXCLUDED (same content, different name => duplicate).
 */
export function dedupKey(args: {
  organizationId: string;
  farmId: string;
  source: string;
  checksum: string;
}): string {
  return [args.organizationId, args.farmId, args.source, args.checksum].join('|');
}
