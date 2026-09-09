/**
 * OLHO Produto — labels mirror (ESM) for the Node test harness.
 * Canonical logic lives in labels.ts.
 */

const JOB_STATUS_LABELS = {
  completed: 'Registrado',
  review_required: 'Precisa de revisão',
  failed: 'Não conseguimos registrar',
  duplicate: 'Já registrado',
  received: 'Recebido',
  processing: 'Processando',
};

export function jobStatusLabel(status) {
  return JOB_STATUS_LABELS[status] ?? 'Recebido';
}

const STATUS_VARIANTS = {
  completed: 'ok',
  review_required: 'warn',
  failed: 'bad',
  duplicate: 'neutral',
  received: 'neutral',
  processing: 'neutral',
};

export function jobStatusVariant(status) {
  return STATUS_VARIANTS[status] ?? 'neutral';
}

const SOURCE_LABELS = {
  manual_xml: 'Nota fiscal (XML)',
  manual_excel: 'Planilha',
  manual_csv: 'Arquivo CSV',
  email: 'E-mail',
  n8n: 'Automação',
};

export function sourceLabel(source) {
  return SOURCE_LABELS[source] ?? 'Documento';
}

export function greetingForHour(hour) {
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function farmSituationLine(pendingCount) {
  if (pendingCount <= 0) return 'Sua fazenda está em dia.';
  if (pendingCount === 1) return '1 item precisa da sua atenção.';
  return `${pendingCount} itens precisam da sua atenção.`;
}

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
];
