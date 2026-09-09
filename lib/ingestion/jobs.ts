import 'server-only';
import type { IngestionDbClient } from '@/lib/ingestion/db';
import type { Json } from '@/types/database.types';
import type { IngestionResult, IngestionSource } from '@/types/ingestion.types';

const toJson = (value: unknown): Json | null => {
  if (value === null || value === undefined) return null;
  return value as Json;
};

/**
 * Persistência do ledger import_jobs via RLS do usuário (sem service_role).
 * A constraint UNIQUE (organization_id, farm_id, source, checksum) é a
 * autoridade final de idempotência sob concorrência: violação 23505 => duplicate.
 */
export async function findJobByChecksum(
  supabase: IngestionDbClient,
  args: { organizationId: string; farmId: string; source: IngestionSource; checksum: string }
): Promise<{ id: string } | null> {
  const { data } = await supabase
    .from('import_jobs')
    .select('id')
    .eq('organization_id', args.organizationId)
    .eq('farm_id', args.farmId)
    .eq('source', args.source)
    .eq('checksum', args.checksum)
    .maybeSingle();
  return (data as { id: string } | null) ?? null;
}

export async function recordCompletedJob(
  supabase: IngestionDbClient,
  result: IngestionResult
): Promise<{ id: string | null; duplicate: boolean }> {
  const { data, error } = await supabase
    .from('import_jobs')
    .insert({
      organization_id: result.envelope.organizationId,
      farm_id: result.envelope.farmId,
      source: result.envelope.source,
      source_identifier: result.envelope.sourceIdentifier,
      original_filename: result.envelope.originalFilename,
      content_type: result.envelope.contentType,
      checksum: result.envelope.checksum,
      status: result.status,
      records_detected: result.counters.recordsDetected,
      records_imported: result.counters.recordsImported,
      records_rejected: result.counters.recordsRejected,
      error_info: toJson(result.errors),
      mapping_info: toJson(result.mapping),
      review_questions: toJson(result.reviewQuestions),
      initiated_by: result.envelope.initiatedBy,
      duplicate_of_job_id: result.duplicateOfJobId,
      received_at: result.envelope.receivedAt,
      processed_at: result.processedAt,
    })
    .select('id')
    .single();

  if (!error && data) return { id: (data as { id: string }).id, duplicate: false };

  const code = (error as { code?: string } | null)?.code;
  if (code === '23505') {
    const existing = await findJobByChecksum(supabase, {
      organizationId: result.envelope.organizationId,
      farmId: result.envelope.farmId,
      source: result.envelope.source,
      checksum: result.envelope.checksum,
    });
    return { id: existing?.id ?? null, duplicate: true };
  }
  return { id: null, duplicate: false };
}
