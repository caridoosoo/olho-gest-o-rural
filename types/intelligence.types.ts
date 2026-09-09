/**
 * OLHO — Milestone 4: Intelligence Layer types.
 * DATABASE → SERVICE → ANALYSIS → INSIGHT → UI.
 * Nenhum número é inventado: tudo deriva de services reais.
 */

export type InsightType =
  | 'spending_change'
  | 'top_expense'
  | 'balance'
  | 'documents_pending'
  | 'documents_failed'
  | 'expiring_document'
  | 'operational'
  | 'farm_indicator'
  | 'empty_state';

export type InsightSeverity = 'critico' | 'importante' | 'atencao' | 'informativo';

export type InsightConfidence = 'alta' | 'media' | 'baixa';

export interface InsightEvidence {
  /** Valores usados no cálculo, já agregados (nunca IDs técnicos). */
  currentValue?: number;
  previousValue?: number;
  variationPct?: number | null;
  recordCount?: number;
  categoryName?: string | null;
}

export interface Insight {
  type: InsightType;
  severity: InsightSeverity;
  title: string;
  summary: string;
  evidence: InsightEvidence;
  period: string;
  /** Origens em linguagem humana, ex: "Movimentações de agosto". */
  sourceRecords: string[];
  confidence: InsightConfidence;
}

export interface PeriodTotals {
  key: string;
  label: string;
  revenue: number;
  expenses: number;
  net: number;
  count: number;
}

export interface SpendingTrend {
  current: PeriodTotals;
  previous: PeriodTotals;
  variationPct: number | null;
  topCategories: { category_id: string; category_name: string; total: number; percentage: number }[];
  outlierCategories: { category_id: string; category_name: string; total: number }[];
}

export interface FarmIndicators {
  farmId: string;
  farmName: string;
  areaHa: number | null;
  herdTotal: number;
  areasTotal: number;
  documentsTotal: number;
  documentsExpiring: number;
}

export type AskIntent =
  | 'month_spending'
  | 'biggest_expense'
  | 'category_spending'
  | 'pending_documents'
  | 'farm_changes'
  | 'balance'
  | 'general';

export interface AskAnswer {
  intent: AskIntent;
  answer: string;
  period: string;
  recordCount: number;
  sources: string[];
  confidence: InsightConfidence;
  /** true quando a resposta veio só do determinístico, sem LLM. */
  deterministic: boolean;
}

export interface IntelligenceAuditEvent {
  userId: string;
  organizationId: string | null;
  farmId: string;
  operation: 'ask' | 'insights';
  at: string;
  provider: 'deterministic' | 'openai';
  model: string | null;
  status: 'ok' | 'fallback' | 'error';
  errorCode?: string;
  requestId?: string;
}
