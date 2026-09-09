/**
 * OLHO Ingestion — deduplication mirror (ESM) for the Node test harness.
 * Canonical logic lives in deduplication.ts.
 */

export function decideDedup({ checksumSeenInScope, sameFarm }) {
  if (!checksumSeenInScope) return { isDuplicate: false, reason: 'FIRST_SEEN' };
  if (sameFarm) return { isDuplicate: true, reason: 'SAME_CONTENT_SAME_SCOPE' };
  return { isDuplicate: false, reason: 'SAME_CONTENT_DIFFERENT_SCOPE_ALLOWED' };
}
