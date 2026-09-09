import 'server-only';

/**
 * Política de idempotência (documentada em docs/architecture/INGESTION.md):
 * - Chave = organization_id + farm_id + source + checksum(SHA-256 do conteúdo bruto).
 * - Mesmo arquivo 2x => DUPLICATE (nenhum dado duplicado).
 * - Mesmo conteúdo com filename diferente => DUPLICATE (filename não entra na chave).
 * - Mesmo arquivo em fazendas diferentes => NÃO é duplicate (escopo distinto).
 * - Retry/reprocessamento => DUPLICATE do job original (retorna duplicateOfJobId).
 * - Concorrência: a constraint UNIQUE (organization_id, farm_id, source, checksum)
 *   no import_jobs é a autoridade final; um dos uploads concorrentes vence e o
 *   outro recebe 409/duplicate. Esta camada faz a checagem otimista pré-insert.
 */
export interface DedupDecision {
  isDuplicate: boolean;
  reason:
    | 'FIRST_SEEN'
    | 'SAME_CONTENT_SAME_SCOPE'
    | 'SAME_CONTENT_DIFFERENT_SCOPE_ALLOWED';
}

export function decideDedup(args: {
  checksumSeenInScope: boolean;
  sameFarm: boolean;
}): DedupDecision {
  if (!args.checksumSeenInScope) return { isDuplicate: false, reason: 'FIRST_SEEN' };
  if (args.sameFarm) return { isDuplicate: true, reason: 'SAME_CONTENT_SAME_SCOPE' };
  return { isDuplicate: false, reason: 'SAME_CONTENT_DIFFERENT_SCOPE_ALLOWED' };
}
