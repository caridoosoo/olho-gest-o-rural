import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { runAutomatedIntake } from '@/lib/ingestion/intake';
import {
  decideEndpointAuth,
  parseBearerToken,
  tokenPrefix,
  type EndpointRow,
} from '@/lib/ingestion/endpoint-auth';
import {
  AUTH_FAIL_PER_IP,
  INTAKE_GLOBAL,
  INTAKE_PER_ENDPOINT,
  authFailLimiter,
  intakeLimiter,
} from '@/lib/ingestion/rate-limit';
import {
  checkSenderTimestamp,
  classifyRetry,
  emailSourceIdentifier,
  isRetryableHttpStatus,
  n8nSourceIdentifier,
  sanitizeEmailEnvelope,
} from '@/lib/ingestion/retry';
import { buildOriginalPath, persistOriginal } from '@/lib/ingestion/storage';
import type { IngestionSource } from '@/types/ingestion.types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface N8nPayload {
  farmId?: unknown;
  filename?: unknown;
  contentType?: unknown;
  sourceIdentifier?: unknown;
  executionId?: unknown;
  emailMessageId?: unknown;
  email?: {
    sender?: unknown;
    recipient?: unknown;
    subject?: unknown;
    sentAt?: unknown;
    messageId?: unknown;
    attachmentId?: unknown;
    attachmentCount?: unknown;
  };
  dataBase64?: unknown;
}

const clientIp = (req: Request): string => {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 80);
  return 'unknown';
};

const denied = (
  status: number,
  error: string,
  message: string,
  extra?: Record<string, unknown>
) =>
  NextResponse.json(
    { error, message, retryable: isRetryableHttpStatus(status), ...extra },
    { status }
  );

/**
 * POST /api/ingestion/n8n — ingestão automática (n8n/e-mail), sem sessão.
 *
 * Auth: `Authorization: Bearer <endpoint-token>` (opaco, por fazenda/canal) +
 * `X-Sent-At` (epoch seconds, ±10 min). Tenant resolvido da linha
 * `ingestion_endpoints` — `farmId` do payload precisa ser IGUAL ao do endpoint.
 */
export async function POST(req: Request) {
  const ip = clientIp(req);

  const global = intakeLimiter.consume('global', INTAKE_GLOBAL);
  if (!global.allowed) {
    return denied(429, 'RATE_LIMITED', 'Muitas requisições.', {
      retryAfterSec: global.retryAfterSec,
    });
  }

  // 1. Endpoint-token authentication (fail-closed, constant-time).
  const candidate = parseBearerToken(req.headers.get('authorization'));
  if (!candidate) {
    const rl = authFailLimiter.consume(`ip:${ip}`, AUTH_FAIL_PER_IP);
    if (!rl.allowed) return denied(429, 'RATE_LIMITED', 'Muitas tentativas.', { retryAfterSec: rl.retryAfterSec });
    return denied(401, 'MISSING_CREDENTIALS', 'Não autorizado.');
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return denied(500, 'SERVER_MISCONFIGURED', 'Armazenamento indisponível.');
  }

  const { data: endpointData } = await admin
    .from('ingestion_endpoints')
    .select('id, organization_id, farm_id, channel, token_hash, enabled, expires_at, failure_count')
    .eq('token_prefix', tokenPrefix(candidate))
    .maybeSingle();
  const endpoint = (endpointData as EndpointRow | null) ?? null;

  const decision = decideEndpointAuth(endpoint, candidate);
  if (!decision.ok) {
    const rl = authFailLimiter.consume(`ip:${ip}`, AUTH_FAIL_PER_IP);
    if (!rl.allowed) return denied(429, 'RATE_LIMITED', 'Muitas tentativas.', { retryAfterSec: rl.retryAfterSec });
    const status = 401;
    return denied(status, decision.error, 'Não autorizado.');
  }

  const authed = decision.endpoint;
  const epLimit = intakeLimiter.consume(`endpoint:${authed.id}`, INTAKE_PER_ENDPOINT);
  if (!epLimit.allowed) {
    return denied(429, 'RATE_LIMITED', 'Limite do endpoint excedido.', {
      retryAfterSec: epLimit.retryAfterSec,
    });
  }

  // 2. Freshness (replay window). n8n regenerates per attempt → retryable.
  const ts = checkSenderTimestamp(req.headers.get('x-sent-at'));
  if (!ts.ok) {
    return denied(400, ts.error, 'Timestamp ausente ou fora da janela.');
  }

  // 3. Payload validation (never trust MIME/size claims; bytes are re-checked).
  let body: N8nPayload;
  try {
    body = (await req.json()) as N8nPayload;
  } catch {
    return denied(400, 'INVALID_PAYLOAD', 'JSON inválido.');
  }

  if (typeof body.farmId !== 'string' || !UUID_RE.test(body.farmId)) {
    return denied(400, 'INVALID_FARM', 'farmId inválido.');
  }
  // Tenant-hopping guard: token is bound to exactly one farm.
  if (body.farmId.toLowerCase() !== authed.farm_id.toLowerCase()) {
    return denied(403, 'TENANT_MISMATCH', 'Endpoint sem acesso a esta fazenda.');
  }
  if (typeof body.filename !== 'string' || body.filename.length === 0 || body.filename.length > 255) {
    return denied(400, 'INVALID_FILENAME', 'filename inválido.');
  }
  if (typeof body.dataBase64 !== 'string' || body.dataBase64.length === 0) {
    return denied(400, 'MISSING_DATA', 'dataBase64 ausente.');
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(Buffer.from(body.dataBase64, 'base64'));
  } catch {
    return denied(400, 'INVALID_DATA', 'dataBase64 inválido.');
  }
  if (bytes.byteLength === 0 || bytes.byteLength > 10 * 1024 * 1024) {
    return denied(400, 'INVALID_SIZE', 'Tamanho inválido (máx 10MB).');
  }

  // 4. Email identity (sanitized envelope; body never accepted/stored).
  const legacyMessageId =
    typeof body.emailMessageId === 'string' && body.emailMessageId !== ''
      ? body.emailMessageId
      : undefined;
  const envelope = sanitizeEmailEnvelope({
    ...(body.email ?? {}),
    ...(legacyMessageId ? { messageId: legacyMessageId, attachmentId: legacyMessageId } : {}),
  });

  let source: IngestionSource;
  let sourceIdentifier: string;
  if (envelope) {
    source = 'email';
    sourceIdentifier = emailSourceIdentifier(envelope.messageId, envelope.attachmentId);
  } else {
    source = authed.channel === 'email' ? 'email' : 'n8n';
    const exec = typeof body.executionId === 'string' && body.executionId !== '' ? body.executionId : null;
    const stable =
      typeof body.sourceIdentifier === 'string' && body.sourceIdentifier !== ''
        ? body.sourceIdentifier.slice(0, 180)
        : null;
    sourceIdentifier =
      stable ?? (exec ? n8nSourceIdentifier(exec, body.filename) : `n8n:${Date.now()}`);
  }

  // 5. Lifecycle: received → process → final (UNIQUE decides races).
  let outcome;
  try {
    outcome = await runAutomatedIntake(admin, {
      bytes,
      filename: body.filename,
      claimedMime: typeof body.contentType === 'string' ? body.contentType : null,
      organizationId: authed.organization_id,
      farmId: authed.farm_id,
      source,
      sourceIdentifier,
      sourceMetadata: envelope
        ? {
            sender: envelope.sender,
            recipient: envelope.recipient,
            subject: envelope.subject,
            sent_at: envelope.sentAt,
            message_id: envelope.messageId,
            attachment_id: envelope.attachmentId,
            attachment_count: envelope.attachmentCount,
            endpoint_id: authed.id,
          }
        : { endpoint_id: authed.id },
      initiatedBy: null,
    });
  } catch {
    return denied(500, 'DB_TRANSIENT', 'Falha temporária. Tente novamente.');
  }

  // 6. Best-effort original persistence (private bucket; never public).
  let storageError: string | null = null;
  if (!outcome.duplicate && outcome.jobId) {
    const path = buildOriginalPath({
      organizationId: authed.organization_id,
      farmId: authed.farm_id,
      jobId: outcome.jobId,
      filename: body.filename,
    });
    const stored = await persistOriginal(
      admin,
      path,
      bytes,
      typeof body.contentType === 'string' ? body.contentType : null
    );
    if (!stored.ok) storageError = stored.error;
  }

  // 7. Endpoint stats (best-effort, never fails the request).
  try {
    const failures = (authed as { failure_count?: number }).failure_count ?? 0;
    await admin
      .from('ingestion_endpoints')
      .update({
        last_used_at: new Date().toISOString(),
        last_status: outcome.result.status,
        failure_count: outcome.result.status === 'failed' ? failures + 1 : 0,
      })
      .eq('id', authed.id);
  } catch {
    // Best-effort only.
  }

  if (outcome.duplicate) {
    return NextResponse.json(
      { status: 'duplicate', jobId: outcome.jobId, duplicate: true, retryable: false },
      { status: 200 }
    );
  }

  const { result, jobId } = outcome;
  const httpStatus = result.status === 'completed' ? 201 : result.status === 'failed' ? 422 : 200;
  const primaryError = result.errors[0]?.code ?? null;
  return NextResponse.json(
    {
      status: result.status,
      jobId,
      counters: result.counters,
      reviewQuestions: result.reviewQuestions,
      errors: result.errors,
      retryable: primaryError ? classifyRetry(primaryError) === 'transient' : false,
      storageError,
    },
    { status: httpStatus }
  );
}
