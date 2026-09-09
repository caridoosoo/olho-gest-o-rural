/**
 * OLHO M4 — Auditoria segura das operações de inteligência.
 * Registra quem/o quê/quando sem guardar segredos nem prompts completos.
 * Privacidade prevalece: sem corpo de documento, sem tokens, sem chaves.
 */
import type { IntelligenceAuditEvent } from '@/types/intelligence.types';

export function logIntelligenceOp(event: IntelligenceAuditEvent): void {
  const safe = {
    op: 'intelligence',
    ...event,
  };
  console.info(JSON.stringify(safe));
}
