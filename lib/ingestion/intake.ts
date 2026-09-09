import 'server-only';
import type { IngestionDbClient } from '@/lib/ingestion/db';
import type { Json } from '@/types/database.types';
import type { IngestionResult } from '@/types/ingestion.types';
import { sha256HexBytes } from '@/lib/ingestion/checksum';
import { processIngestion } from '@/lib/ingestion/service';

export interface AutomatedIntakeInput {
  bytes: Uint8Array;
  filename: string;
  claimedMime: string | null;
  organizationId: string;
  farmId: string;
  source: 'email' | 'n8n' | 'manual_xml' | 'manual_excel' | 'manual_csv';
  sourceIdentifier: string;
  sourceMetadata: Record<string, string | number | boolean | null> | null;
  initiatedBy: string | null;
}

export interface IntakeOutcome {
  result: IngestionResult;
  jobId: string | null;
  duplicate: boolean;
}

const asJson = (value: unknown): Json | null =>
  value === null || value === undefined ? null : (value as Json);

async function findDuplicateId(
  admin: IngestionDbClient,
  args: { organizationId: string; farmId: string; source: string; checksum: string; sourceIdentifier: string }
): Promise<string | null> {
  const byChecksum = await admin
    .from('import_jobs')
    .select('id')
    .eq('organization_id', args.organizationId)
    .eq('farm_id', args.farmId)
    .eq('source', args.source)
    .eq('checksum', args.checksum)
    .maybeSingle();
  const row = (byChecksum.data as { id: string } | null) ?? null;
  if (row) return row.id;
  const byIdentifier = await admin
    .from('import_jobs')
    .select('id')
    .eq('farm_id', args.farmId)
    .eq('source_identifier', args.sourceIdentifier)
    .maybeSingle();
  return ((byIdentifier.data as { id: string } | null) ?? null)?.id ?? null;
}

/**
 * Automated intake with a visible lifecycle: `received` is persisted BEFORE
 * processing so in-flight work is observable and concurrent duplicates are
 * decided by the database UNIQUE constraints, not by racy pre-checks.
 */
export async function runAutomatedIntake(
  admin: IngestionDbClient,
  input: AutomatedIntakeInput
): Promise<IntakeOutcome> {
  const receivedAt = new Date().toISOString();
  const checksum = sha256HexBytes(input.bytes);

  const { data: inserted, error: insertError } = await admin
    .from('import_jobs')
    .insert({
      organization_id: input.organizationId,
      farm_id: input.farmId,
      source: input.source,
      source_identifier: input.sourceIdentifier,
      original_filename: input.filename,
      content_type: input.claimedMime,
      checksum,
      status: 'received',
      records_detected: 0,
      records_imported: 0,
      records_rejected: 0,
      error_info: null,
      mapping_info: null,
      review_questions: null,
      source_metadata: asJson(input.sourceMetadata),
      initiated_by: input.initiatedBy,
      received_at: receivedAt,
      processed_at: null,
    })
    .select('id')
    .single();

  if (insertError) {
    const code = (insertError as { code?: string }).code;
    if (code === '23505') {
      // Lost the race (checksum or message-level) → duplicate of the winner.
      // No reprocessing: the winner already ran the pipeline.
      const winnerId = await findDuplicateId(admin, {
        organizationId: input.organizationId,
        farmId: input.farmId,
        source: input.source,
        checksum,
        sourceIdentifier: input.sourceIdentifier,
      });
      const result = await processIngestion({
        bytes: input.bytes,
        filename: input.filename,
        claimedMime: input.claimedMime,
        organizationId: input.organizationId,
        farmId: input.farmId,
        source: input.source,
        sourceIdentifier: input.sourceIdentifier,
        initiatedBy: input.initiatedBy,
        checksumSeenInScope: true,
        duplicateOfJobId: winnerId,
      });
      return { result: { ...result, duplicateOfJobId: winnerId }, jobId: winnerId, duplicate: true };
    }
    throw insertError;
  }

  const jobId = (inserted as { id: string }).id;

  const result = await processIngestion({
    bytes: input.bytes,
    filename: input.filename,
    claimedMime: input.claimedMime,
    organizationId: input.organizationId,
    farmId: input.farmId,
    source: input.source,
    sourceIdentifier: input.sourceIdentifier,
    initiatedBy: input.initiatedBy,
    checksumSeenInScope: false,
  });

  await admin
    .from('import_jobs')
    .update({
      status: result.status,
      records_detected: result.counters.recordsDetected,
      records_imported: result.counters.recordsImported,
      records_rejected: result.counters.recordsRejected,
      error_info: asJson(result.errors),
      mapping_info: asJson(result.mapping),
      review_questions: asJson(result.reviewQuestions),
      processed_at: result.processedAt,
    })
    .eq('id', jobId);

  return { result, jobId, duplicate: result.status === 'duplicate' };
}
