/**
 * OLHO Ingestion — storage mirror (CJS) for the Node test harness.
 * Canonical logic lives in storage.ts.
 * CJS de propósito: ver lib/constants/categories.js.
 */

const INGESTION_BUCKET = 'ingestion-originals';

function buildOriginalPath({ organizationId, farmId, jobId, filename }) {
  const safeName = String(filename).replace(/[\\/]/g, '_').slice(0, 200);
  return `org/${organizationId}/farm/${farmId}/${jobId}/${safeName}`;
}

async function persistOriginal(admin, path, bytes, contentType) {
  try {
    const { error } = await admin.storage.from(INGESTION_BUCKET).upload(path, bytes, {
      contentType: contentType ?? 'application/octet-stream',
      upsert: false,
    });
    if (error) return { ok: false, error: String(error.message).slice(0, 200) };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.slice(0, 200) : 'STORAGE_FAILED' };
  }
}

module.exports = { INGESTION_BUCKET, buildOriginalPath, persistOriginal };
