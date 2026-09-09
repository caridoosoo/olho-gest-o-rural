/**
 * OLHO Produto — linguagem humana (pt-BR, sentence case).
 * Regra: a UI nunca expõe status técnicos (review_required, ingestion, UUID,
 * SQL). Este módulo centraliza o vocabulário; testes travam cada termo.
 */

export type HumanJobStatus = 'Registrado' | 'Precisa de revisão' | 'Não conseguimos registrar' | 'Já registrado' | 'Recebido' | 'Processando';

const JOB_STATUS_LABELS: Record<string, HumanJobStatus> = {
  completed: 'Registrado',
  review_required: 'Precisa de revisão',
  failed: 'Não conseguimos registrar',
  duplicate: 'Já registrado',
  received: 'Recebido',
  processing: 'Processando',
};

export function jobStatusLabel(status: string): HumanJobStatus {
  return JOB_STATUS_LABELS[status] ?? 'Recebido';
}

export type StatusVariant = 'ok' | 'warn' | 'bad' | 'neutral';

const STATUS_VARIANTS: Record<string, StatusVariant> = {
  completed: 'ok',
  review_required: 'warn',
  failed: 'bad',
  duplicate: 'neutral',
  received: 'neutral',
  processing: 'neutral',
};

/** Variante visual por status — única fonte; componentes nunca mapeiam literais técnicos. */
export function jobStatusVariant(status: string): StatusVariant {
  return STATUS_VARIANTS[status] ?? 'neutral';
}

const SOURCE_LABELS: Record<string, string> = {
  manual_xml: 'Nota fiscal (XML)',
  manual_excel: 'Planilha',
  manual_csv: 'Arquivo CSV',
  email: 'E-mail',
  n8n: 'Automação',
};

export function sourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? 'Documento';
}

export function greetingForHour(hour: number): 'Bom dia' | 'Boa tarde' | 'Boa noite' {
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Linha de situação da fazenda a partir de pendências reais (zero = em dia). */
export function farmSituationLine(pendingCount: number): string {
  if (pendingCount <= 0) return 'Sua fazenda está em dia.';
  if (pendingCount === 1) return '1 item precisa da sua atenção.';
  return `${pendingCount} itens precisam da sua atenção.`;
}

/** Termos técnicos proibidos na interface do produto. */
export const FORBIDDEN_UI_TERMS = [
  'ingest',
  'review_required',
  'stack trace',
  'UUID',
  'RLS',
  'normaliz',
  'pipeline',
  'webhook',
  'Copilot',
] as const;
