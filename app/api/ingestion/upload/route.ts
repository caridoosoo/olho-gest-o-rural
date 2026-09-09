import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { processIngestion } from '@/lib/ingestion/service';
import { findJobByChecksum, recordCompletedJob } from '@/lib/ingestion/jobs';
import { resolveIngestionTenant, TenantResolutionError } from '@/lib/ingestion/tenant';
import type { IngestionSource } from '@/types/ingestion.types';

const SOURCE_BY_EXT: Record<string, IngestionSource> = {
  xml: 'manual_xml',
  xlsx: 'manual_excel',
  csv: 'manual_csv',
};

/**
 * POST /api/ingestion/upload — upload manual autenticado (XML/Excel/CSV).
 * Transporte: multipart/form-data { file, farmId }.
 * Tenant resolvido no servidor; organization_id do cliente nunca é confiável.
 */
export async function POST(req: NextRequest) {
  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return NextResponse.json(
      { error: 'SERVER_MISCONFIGURED', message: 'Armazenamento indisponível.' },
      { status: 500 }
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json(
      { error: 'INVALID_PAYLOAD', message: 'Formulário inválido.' },
      { status: 400 }
    );
  }

  const file = form.get('file');
  const farmId = form.get('farmId');
  if (!(file instanceof File) || typeof farmId !== 'string' || farmId.trim() === '') {
    return NextResponse.json(
      { error: 'INVALID_PAYLOAD', message: 'Envie file e farmId.' },
      { status: 400 }
    );
  }

  let tenant;
  try {
    tenant = await resolveIngestionTenant(supabase, farmId.trim());
  } catch (e) {
    if (e instanceof TenantResolutionError) {
      const status = e.code === 'UNAUTHENTICATED' ? 401 : e.code === 'FORBIDDEN' ? 403 : 404;
      return NextResponse.json({ error: e.code, message: 'Acesso negado.' }, { status });
    }
    throw e;
  }

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const source = SOURCE_BY_EXT[ext];
  if (!source) {
    return NextResponse.json(
      { error: 'EXTENSION_NOT_SUPPORTED', message: 'Use .xml, .xlsx ou .csv.' },
      { status: 400 }
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const { sha256HexBytes } = await import('@/lib/ingestion/checksum');
  const checksum = sha256HexBytes(bytes);

  // Checagem otimista de idempotência antes de processar.
  const existing = await findJobByChecksum(supabase, {
    organizationId: tenant.organizationId,
    farmId: tenant.farmId,
    source,
    checksum,
  });
  if (existing) {
    return NextResponse.json(
      { status: 'duplicate', jobId: existing.id, duplicate: true },
      { status: 200 }
    );
  }

  const result = await processIngestion({
    bytes,
    filename: file.name,
    claimedMime: file.type || null,
    organizationId: tenant.organizationId,
    farmId: tenant.farmId,
    source,
    sourceIdentifier: `manual:${file.name}`,
    initiatedBy: tenant.userId,
    checksumSeenInScope: false,
  });

  if (result.status === 'duplicate') {
    return NextResponse.json({ status: 'duplicate', duplicate: true }, { status: 200 });
  }

  const persisted = await recordCompletedJob(supabase, result);
  if (persisted.duplicate) {
    return NextResponse.json(
      { status: 'duplicate', jobId: persisted.id, duplicate: true },
      { status: 200 }
    );
  }

  const httpStatus = result.status === 'completed' ? 201 : result.status === 'failed' ? 422 : 200;
  return NextResponse.json(
    {
      status: result.status,
      jobId: persisted.id,
      counters: result.counters,
      mapping: result.mapping,
      reviewQuestions: result.reviewQuestions,
      errors: result.errors,
      recordsPreview: result.records.slice(0, 20),
    },
    { status: httpStatus }
  );
}
