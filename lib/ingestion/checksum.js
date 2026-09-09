/**
 * OLHO Ingestion — checksum mirror (CJS) for the Node test harness.
 * Canonical logic lives in checksum.ts; this file must stay byte-equivalent.
 * CJS de propósito: ver lib/constants/categories.js.
 */
const crypto = require('node:crypto');

function sha256HexBytes(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

function sha256HexText(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function dedupKey({ organizationId, farmId, source, checksum }) {
  return [organizationId, farmId, source, checksum].join('|');
}

module.exports = { sha256HexBytes, sha256HexText, dedupKey };
