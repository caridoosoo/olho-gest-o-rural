/**
 * OLHO Ingestion — deduplication mirror (CJS) for the Node test harness.
 * Canonical logic lives in deduplication.ts.
 * CJS de propósito: ver lib/constants/categories.js.
 */

function decideDedup({ checksumSeenInScope, sameFarm }) {
  if (!checksumSeenInScope) return { isDuplicate: false, reason: 'FIRST_SEEN' };
  if (sameFarm) return { isDuplicate: true, reason: 'SAME_CONTENT_SAME_SCOPE' };
  return { isDuplicate: false, reason: 'SAME_CONTENT_DIFFERENT_SCOPE_ALLOWED' };
}

module.exports = { decideDedup };
