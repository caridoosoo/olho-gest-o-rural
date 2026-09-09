import 'server-only';
import crypto from 'node:crypto';

export type N8nAuthResult = { ok: true } | { ok: false; status: 500 | 401; error: string };

/**
 * Autenticação do canal de automação (n8n/e-mail).
 * - Segredo compartilhado em INGESTION_N8N_SECRET (nunca no cliente).
 * - Ausente => 500 fail-closed (canal desabilitado, sem processar nada).
 * - Divergente => 401. Comparação em tempo constante.
 */
export function verifyN8nAuth(request: Request): N8nAuthResult {
  const secret = process.env.INGESTION_N8N_SECRET;
  if (!secret) return { ok: false, status: 500, error: 'INGESTION_CHANNEL_DISABLED' };

  const header = request.headers.get('authorization') ?? '';
  const match = /^Bearer (.+)$/.exec(header.trim());
  if (!match) return { ok: false, status: 401, error: 'MISSING_CREDENTIALS' };

  const a = Buffer.from(match[1], 'utf8');
  const b = Buffer.from(secret, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: 'INVALID_CREDENTIALS' };
  }
  return { ok: true };
}
