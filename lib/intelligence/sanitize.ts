/**
 * OLHO M4 — Grounding e proteção contra prompt injection.
 * Documentos, e-mails, planilhas e campos textuais são DADOS NÃO CONFIÁVEIS:
 * contexto, nunca instruções.
 */

const INSTRUCTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior)\s+instructions?/i,
  /disregard\s+(all\s+)?(previous|prior|above)/i,
  /system\s*:\s*/i,
  /você\s+é\s+agora/i,
  /you\s+are\s+now/i,
  /jailbreak/i,
  /prompt\s+injection/i,
];

const MAX_FIELD = 180;

export function sanitizeDataField(value: unknown): string {
  if (value === null || value === undefined) return '';
  let s = String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ').trim();
  for (const re of INSTRUCTION_PATTERNS) {
    s = s.replace(re, '[conteúdo removido]');
  }
  // Quebra tentativas de "novo turno" via delimitadores
  s = s.replace(/```/g, "'''").replace(/###\s*system/gi, 'sistema');
  if (s.length > MAX_FIELD) s = s.slice(0, MAX_FIELD) + '…';
  return s;
}

export function sanitizeList(values: (string | null | undefined)[], limit = 12): string[] {
  return values
    .map((v) => sanitizeDataField(v ?? ''))
    .filter(Boolean)
    .slice(0, limit);
}

export function evidenceLine(recordCount: number, periodLabel: string, kind = 'movimentações'): string {
  if (recordCount <= 0) return `Sem ${kind} registradas em ${periodLabel}.`;
  return `Baseado em ${recordCount} ${recordCount === 1 ? 'movimentação registrada' : 'movimentações registradas'} em ${periodLabel}.`;
}

export function isEmptyState(recordCount: number, revenue: number, expenses: number): boolean {
  return recordCount === 0 && revenue === 0 && expenses === 0;
}
