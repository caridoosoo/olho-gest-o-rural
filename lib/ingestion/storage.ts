import 'server-only';
import type { IngestionDbClient } from '@/lib/ingestion/db';

export const INGESTION_BUCKET = 'ingestion-originals';

/**
 * Tenant-scoped object path. The jobId segment binds the object to its audit
 * row (mirrors the storage RLS policy in 202609090002).
 */
export function buildOriginalPath(args: {
  organizationId: string;
  farmId: string;
  jobId: string;
  filename: string;
}): string {
  const safeName = args.filename.replace(/[\\/]/g, '_').slice(0, 200);
  return `org/${args.organizationId}/farm/${args.farmId}/${args.jobId}/${safeName}`;
}

/**
 * Best-effort persistence of the original file (private bucket, no public URL).
 * Callers treat failure as TRANSIENT: the job/audit is never lost because of
 * storage, and the error is returned retryable.
 */
export async function persistOriginal(
  admin: IngestionDbClient,
  path: string,
  bytes: Uint8Array,
  contentType: string | null
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { error } = await admin.storage
      .from(INGESTION_BUCKET)
      .upload(path, bytes, {
        contentType: contentType ?? 'application/octet-stream',
        upsert: false,
      });
    if (error) return { ok: false, error: error.message.slice(0, 200) };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.slice(0, 200) : 'STORAGE_FAILED' };
  }
}
