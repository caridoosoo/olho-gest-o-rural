/**
 * OLHO Produto — labels mirror (CJS) for the Node test harness.
 * Canonical logic lives in labels.ts.
 * CJS de propósito: ver lib/constants/categories.js.
 */

const JOB_STATUS_LABELS = {
  completed: 'Registrado',
  review_required: 'Precisa de revisão',
  failed: 'Não conseguimos registrar',
  duplicate: 'Já registrado',
  received: 'Recebido',
  processing: 'Processando',
};

function jobStatusLabel(status) {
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

function jobStatusVariant(status) {
  return STATUS_VARIANTS[status] ?? 'neutral';
}

const SOURCE_LABELS = {
  manual_xml: 'Nota fiscal (XML)',
  manual_excel: 'Planilha',
  manual_csv: 'Arquivo CSV',
  email: 'E-mail',
  n8n: 'Automação',
};

function sourceLabel(source) {
  return SOURCE_LABELS[source] ?? 'Documento';
}

function greetingForHour(hour) {
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function farmSituationLine(pendingCount) {
  if (pendingCount <= 0) return 'Sua fazenda está em dia.';
  if (pendingCount === 1) return '1 item precisa da sua atenção.';
  return `${pendingCount} itens precisam da sua atenção.`;
}

const FORBIDDEN_UI_TERMS = [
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

module.exports = { jobStatusLabel, jobStatusVariant, sourceLabel, greetingForHour, farmSituationLine, FORBIDDEN_UI_TERMS };
