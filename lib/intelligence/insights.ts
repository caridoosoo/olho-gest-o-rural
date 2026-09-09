/**
 * OLHO M4 — Insights estruturados a partir de análise determinística.
 * Cada insight responde: o que aconteceu, por que importa, evidência,
 * período e origem. Sem jargão. Sem inundar o produtor.
 */
import 'server-only';
import type { Insight, InsightSeverity } from '@/types/intelligence.types';
import type { FinancialEntry } from '@/types/finance.types';
import type { DocumentRecord } from '@/types/documents.types';
import { getSpendingTrend, monthKeyOf, totalsForMonth, previousMonthKey, monthLabelPtBr } from './analytics';
import { evidenceLine } from './sanitize';

interface InsightInput {
  farmId: string;
  farmName: string;
  entries: FinancialEntry[];
  jobs: { status: string; originalFilename: string | null }[];
  documents: DocumentRecord[];
  now?: Date;
}

const rank: Record<InsightSeverity, number> = { critico: 0, importante: 1, atencao: 2, informativo: 3 };

export function buildFarmInsights(input: InsightInput): Insight[] {
  const now = input.now ?? new Date();
  const trend = getSpendingTrend(input.entries, now);
  const cur = trend.current;
  const prev = trend.previous;
  const out: Insight[] = [];

  const periodLabel = cur.label;
  const sources = [`Movimentações de ${periodLabel.toLowerCase()}`];

  // 1. Variação relevante de despesas (>=15% com base mínima)
  if (trend.variationPct !== null && Math.abs(trend.variationPct) >= 15 && (cur.expenses >= 500 || prev.expenses >= 500)) {
    const up = trend.variationPct > 0;
    out.push({
      type: 'spending_change',
      severity: Math.abs(trend.variationPct) >= 40 ? 'importante' : 'atencao',
      title: up ? 'Seus gastos subiram este mês' : 'Seus gastos caíram este mês',
      summary: up
        ? `Seu gasto subiu ${trend.variationPct}% em ${periodLabel.toLowerCase()} em relação ao mês anterior.`
        : `Seu gasto caiu ${Math.abs(trend.variationPct)}% em ${periodLabel.toLowerCase()} em relação ao mês anterior.`,
      evidence: {
        currentValue: cur.expenses,
        previousValue: prev.expenses,
        variationPct: trend.variationPct,
        recordCount: cur.count,
      },
      period: periodLabel,
      sourceRecords: sources,
      confidence: cur.count >= 5 ? 'alta' : 'media',
    });
  }

  // 2. Maior despesa do mês
  const top = trend.topCategories[0];
  if (top && cur.expenses > 0) {
    out.push({
      type: 'top_expense',
      severity: top.percentage >= 50 ? 'importante' : 'informativo',
      title: `Maior gasto: ${top.category_name}`,
      summary: `${top.category_name} concentrou ${top.percentage}% das saídas de ${periodLabel.toLowerCase()}.`,
      evidence: { currentValue: top.total, recordCount: cur.count, categoryName: top.category_name },
      period: periodLabel,
      sourceRecords: sources,
      confidence: cur.count >= 5 ? 'alta' : 'media',
    });
  }

  // 3. Saldo do mês
  if (cur.count > 0) {
    const negative = cur.net < 0;
    out.push({
      type: 'balance',
      severity: negative && Math.abs(cur.net) >= 1000 ? 'importante' : 'informativo',
      title: negative ? 'Mês no vermelho' : 'Mês com sobra',
      summary: negative
        ? `As saídas superaram as entradas em ${periodLabel.toLowerCase()}.`
        : `As entradas cobriram as saídas em ${periodLabel.toLowerCase()}.`,
      evidence: { currentValue: cur.net, recordCount: cur.count },
      period: periodLabel,
      sourceRecords: sources,
      confidence: 'alta',
    });
  }

  // 4. Documentos precisando de revisão
  const reviewCount = input.jobs.filter((j) => j.status === 'review_required').length;
  if (reviewCount > 0) {
    out.push({
      type: 'documents_pending',
      severity: reviewCount >= 5 ? 'importante' : 'atencao',
      title: reviewCount === 1 ? '1 documento precisa de revisão' : `${reviewCount} documentos precisam de revisão`,
      summary:
        reviewCount === 1
          ? 'Você tem 1 documento aguardando conferência antes de entrar no financeiro.'
          : `Você tem ${reviewCount} documentos aguardando conferência antes de entrar no financeiro.`,
      evidence: { recordCount: reviewCount },
      period: 'Últimos documentos recebidos',
      sourceRecords: ['Documentos recebidos'],
      confidence: 'alta',
    });
  }

  // 5. Falhas de registro
  const failed = input.jobs.filter((j) => j.status === 'failed').length;
  if (failed > 0) {
    out.push({
      type: 'documents_failed',
      severity: 'importante',
      title: failed === 1 ? '1 documento não foi registrado' : `${failed} documentos não foram registrados`,
      summary: 'Envie novamente para não perder o lançamento.',
      evidence: { recordCount: failed },
      period: 'Últimos documentos recebidos',
      sourceRecords: ['Documentos recebidos'],
      confidence: 'alta',
    });
  }

  // 6. Documentos vencendo (compliance)
  const expiring = input.documents.filter((d) => d.status === 'expired' || d.status === 'expiring_soon');
  if (expiring.length > 0) {
    const expired = expiring.filter((d) => d.status === 'expired').length;
    out.push({
      type: 'expiring_document',
      severity: expired > 0 ? 'critico' : 'importante',
      title: expired > 0 ? 'Documento vencido precisa de atenção' : 'Documento vencendo em breve',
      summary:
        expired > 0
          ? `Você tem ${expired} documento(s) vencido(s). Regularize para evitar bloqueio de crédito e GTA.`
          : `Você tem ${expiring.length} documento(s) vencendo nos próximos 30 dias.`,
      evidence: { recordCount: expiring.length },
      period: 'Validade dos documentos',
      sourceRecords: ['Documentos da fazenda'],
      confidence: 'alta',
    });
  }

  // 7. Estado vazio real (sem mocks)
  if (cur.count === 0 && input.jobs.length === 0) {
    out.push({
      type: 'empty_state',
      severity: 'informativo',
      title: 'Sem movimentações ainda',
      summary: 'Envie o primeiro documento para ver a situação da fazenda aqui.',
      evidence: { recordCount: 0 },
      period: periodLabel,
      sourceRecords: [],
      confidence: 'alta',
    });
  }

  // Deduplicação por (type+title) e ordenação por severidade
  const seen = new Set<string>();
  const deduped = out.filter((i) => {
    const k = `${i.type}:${i.title}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  // Máximo 4 insights: não inundar o produtor
  return deduped.sort((a, b) => rank[a.severity] - rank[b.severity]).slice(0, 4);
}

export { evidenceLine, monthKeyOf, totalsForMonth, previousMonthKey, monthLabelPtBr };
