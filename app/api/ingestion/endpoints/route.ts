import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { IngestionDbClient } from '@/lib/ingestion/db';
import { resolveIngestionTenant, TenantResolutionError } from '@/lib/ingestion/tenant';
import {
  generateEndpointToken,
  generateInboundLocalPart,
} from '@/lib/ingestion/endpoint-auth';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const inboundDomain = (): string =>
  (process.env.INGESTION_INBOUND_DOMAIN ?? 'in.olho.local').slice(0, 120);

interface RpcCapable {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rpc(fn: string, params: Record<string, string>): any;
}

async function requireManager(
  supabase: IngestionDbClient & RpcCapable,
  farmId: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const { data, error } = await supabase.rpc('has_farm_permission', {
    target_farm_id: farmId,
    permission_code: 'tenant.manage',
  });
  if (error || data !== true) return { ok: false, status: 403, error: 'FORBIDDEN' };
  return { ok: true };
}

async function userClient(): Promise<IngestionDbClient & RpcCapable> {
  return (await createClient()) as unknown as IngestionDbClient & RpcCapable;
}

/**
 * GET /api/ingestion/endpoints?farmId=… — status da integração (managers).
 * Retorna endpoints SEM hashes + últimos 5 jobs. Base para a UI futura.
 */
export async function GET(req: NextRequest) {
  let supabase: IngestionDbClient & RpcCapable;
  try {
    supabase = await userClient();
  } catch {
    return NextResponse.json(
      { error: 'SERVER_MISCONFIGURED', message: 'Armazenamento indisponível.' },
      { status: 500 }
    );
  }
  const farmId = req.nextUrl.searchParams.get('farmId') ?? '';
  if (!UUID_RE.test(farmId)) {
    return NextResponse.json({ error: 'INVALID_FARM', message: 'farmId inválido.' }, { status: 400 });
  }
  try {
    await resolveIngestionTenant(supabase, farmId);
  } catch (e) {
    if (e instanceof TenantResolutionError) {
      const status = e.code === 'UNAUTHENTICATED' ? 401 : e.code === 'FORBIDDEN' ? 403 : 404;
      return NextResponse.json({ error: e.code, message: 'Acesso negado.' }, { status });
    }
    throw e;
  }
  const manager = await requireManager(supabase, farmId);
  if (!manager.ok) {
    return NextResponse.json({ error: manager.error, message: 'Acesso negado.' }, { status: manager.status });
  }

  const { data: endpoints } = await supabase
    .from('ingestion_endpoints')
    .select(
      'id, channel, label, inbound_email, enabled, expires_at, last_used_at, last_status, failure_count, created_at'
    )
    .eq('farm_id', farmId)
    .order('created_at', { ascending: false });

  const { data: recentJobs } = await supabase
    .from('import_jobs')
    .select('id, source, status, records_detected, records_imported, records_rejected, received_at, processed_at')
    .eq('farm_id', farmId)
    .order('received_at', { ascending: false })
    .limit(5);

  return NextResponse.json({ endpoints: endpoints ?? [], recentJobs: recentJobs ?? [] });
}

/**
 * POST /api/ingestion/endpoints — { action: create|rotate|revoke, farmId, ... }.
 * Plaintext do token retornado UMA vez (create/rotate). Revoke desabilita.
 */
export async function POST(req: NextRequest) {
  let supabase: IngestionDbClient & RpcCapable;
  try {
    supabase = await userClient();
  } catch {
    return NextResponse.json(
      { error: 'SERVER_MISCONFIGURED', message: 'Armazenamento indisponível.' },
      { status: 500 }
    );
  }
  let body: {
    action?: unknown;
    farmId?: unknown;
    channel?: unknown;
    label?: unknown;
    expiresAt?: unknown;
    endpointId?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'INVALID_PAYLOAD', message: 'JSON inválido.' }, { status: 400 });
  }

  if (typeof body.farmId !== 'string' || !UUID_RE.test(body.farmId)) {
    return NextResponse.json({ error: 'INVALID_FARM', message: 'farmId inválido.' }, { status: 400 });
  }
  let tenant;
  try {
    tenant = await resolveIngestionTenant(supabase, body.farmId);
  } catch (e) {
    if (e instanceof TenantResolutionError) {
      const status = e.code === 'UNAUTHENTICATED' ? 401 : e.code === 'FORBIDDEN' ? 403 : 404;
      return NextResponse.json({ error: e.code, message: 'Acesso negado.' }, { status });
    }
    throw e;
  }
  const manager = await requireManager(supabase, tenant.farmId);
  if (!manager.ok) {
    return NextResponse.json({ error: manager.error, message: 'Acesso negado.' }, { status: manager.status });
  }

  if (body.action === 'create') {
    if (body.channel !== 'email' && body.channel !== 'n8n') {
      return NextResponse.json({ error: 'INVALID_CHANNEL', message: 'channel: email|n8n.' }, { status: 400 });
    }
    const { token, prefix, hash } = generateEndpointToken();
    const local = generateInboundLocalPart();
    const { data, error } = await supabase
      .from('ingestion_endpoints')
      .insert({
        organization_id: tenant.organizationId,
        farm_id: tenant.farmId,
        channel: body.channel,
        label: typeof body.label === 'string' ? body.label.slice(0, 120) : '',
        inbound_local_part: local,
        inbound_email: `${local}@${inboundDomain()}`,
        token_prefix: prefix,
        token_hash: hash,
        expires_at: typeof body.expiresAt === 'string' ? body.expiresAt : null,
        created_by: tenant.userId,
      })
      .select('id, inbound_email, channel, enabled, expires_at, created_at')
      .single();
    if (error) {
      const code = (error as { code?: string }).code;
      if (code === '23505') {
        return NextResponse.json(
          { error: 'ENDPOINT_EXISTS', message: 'Já existe endpoint deste canal.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: 'DB_TRANSIENT', message: 'Falha temporária.' }, { status: 500 });
    }
    return NextResponse.json({ endpoint: data, token }, { status: 201 });
  }

  if (body.action === 'rotate') {
    if (typeof body.endpointId !== 'string' || !UUID_RE.test(body.endpointId)) {
      return NextResponse.json({ error: 'INVALID_ENDPOINT', message: 'endpointId inválido.' }, { status: 400 });
    }
    const { token, prefix, hash } = generateEndpointToken();
    const { data, error } = await supabase
      .from('ingestion_endpoints')
      .update({ token_prefix: prefix, token_hash: hash, failure_count: 0 })
      .eq('id', body.endpointId)
      .eq('farm_id', tenant.farmId)
      .select('id, channel, enabled')
      .maybeSingle();
    if (error || !data) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Endpoint não encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ endpoint: data, token }, { status: 200 });
  }

  if (body.action === 'revoke') {
    if (typeof body.endpointId !== 'string' || !UUID_RE.test(body.endpointId)) {
      return NextResponse.json({ error: 'INVALID_ENDPOINT', message: 'endpointId inválido.' }, { status: 400 });
    }
    const { data, error } = await supabase
      .from('ingestion_endpoints')
      .update({ enabled: false })
      .eq('id', body.endpointId)
      .eq('farm_id', tenant.farmId)
      .select('id, channel, enabled')
      .maybeSingle();
    if (error || !data) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'Endpoint não encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ endpoint: data }, { status: 200 });
  }

  return NextResponse.json({ error: 'INVALID_ACTION', message: 'action: create|rotate|revoke.' }, { status: 400 });
}
