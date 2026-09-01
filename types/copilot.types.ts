/**
 * OLHO Gestão Rural — Copilot Agro AI & Agricultural Intelligence Domain Types
 * Strict TypeScript models for OpenAI Copilot, Intelligence Engines, and telemetry contexts.
 */

import type { Farm, Profile } from './tenant.types';
import type { FinancialSummary, FinancialEntry } from './finance.types';
import type { HerdMetrics, Animal } from './herd.types';
import type { DocumentRecord } from './documents.types';
import type { AgroClimaticMetrics } from './weather.types';

// ==========================================
// 1. COPILOT MESSAGE & CHAT CONTRACTS
// ==========================================

export type CopilotMessageRole = 'user' | 'assistant' | 'system';
export type CopilotConfidence = 'high' | 'medium' | 'insufficient_data';
export type AttentionSeverity = 'critico' | 'aviso' | 'info' | 'critical' | 'warning';

export interface CopilotHighlight {
  label: string;
  value: string;
  badgeClass?: string;
}

export interface CopilotAction {
  id: string;
  title: string;
  description?: string;
  actionType: 'navigate' | 'filter' | 'export' | 'create_entry';
  targetUrl: string;
}

export interface CopilotMessage {
  id: string;
  role: CopilotMessageRole;
  content: string;
  timestamp: string;
  confidenceScore?: number;
  confidence?: CopilotConfidence;
  sourcesUsed?: string[];
  highlights?: CopilotHighlight[];
  suggestedActions?: CopilotAction[];
}

export interface CopilotQueryRequest {
  farmId: string;
  prompt: string;
  conversationHistory?: { role: CopilotMessageRole; content: string }[];
}

export interface CopilotQueryResponse {
  answer: string;
  confidence: CopilotConfidence;
  sourcesUsed: string[];
  highlights?: CopilotHighlight[];
  suggestedActions: CopilotAction[];
  dataFreshness: string;
}

// ==========================================
// 2. CONTEXT & DATA GROUNDING MODELS
// ==========================================

export interface FarmContextData {
  farm: Farm;
  profile?: Profile | null;
  financeSummary: FinancialSummary;
  herdMetrics: HerdMetrics;
  expiringDocuments: DocumentRecord[];
  weatherMetrics?: AgroClimaticMetrics | null;
}

export interface FarmIntelligenceContext {
  farm: Farm;
  profile?: Profile | null;
  financeSummary: FinancialSummary;
  entries: FinancialEntry[];
  animals: Animal[];
  herdMetrics: HerdMetrics;
  documents: DocumentRecord[];
  weather: AgroClimaticMetrics | null;
}

// ==========================================
// 3. MORNING BRIEF ENGINE CONTRACTS
// ==========================================

export type HealthScoreStatus = 'excelente' | 'bom' | 'atencao' | 'critico';

export interface MorningBriefHighlightWeather {
  tempMinC: number;
  tempMaxC: number;
  currentTempC: number;
  relativeHumidity: number;
  windSpeedKmH: number;
  rainProbability: number;
  deltaT: number;
  sprayingStatus: 'favoravel' | 'atencao' | 'desfavoravel';
  sprayingRecommendation: string;
  thi: number;
  thiStatus: 'conforto' | 'alerta_leve' | 'estresse_moderado' | 'emergencia';
}

export interface MorningBriefHighlightFinancial {
  netResult: number;
  totalRevenue: number;
  totalExpenses: number;
  cashflowStatus: 'positivo' | 'equilibrado' | 'deficitario';
}

export interface MorningBriefHighlightHerd {
  totalActive: number;
  stockingRateUA: number;
  stockingStatus: 'adequada' | 'sobrecarga' | 'sublotacao';
  unweighedAnimalsCount: number;
}

export interface MorningBriefHighlightCompliance {
  expiredCount: number;
  expiring15dCount: number;
  expiring30dCount: number;
  urgentDocNames: string[];
}

export interface MorningBrief {
  greeting: string;
  producerFirstName: string;
  farmName: string;
  dateFormatted: string;
  healthScore: number;
  healthStatus: HealthScoreStatus;
  headline: string;
  summaryText: string;
  weatherHighlight: MorningBriefHighlightWeather;
  financialHighlight: MorningBriefHighlightFinancial;
  herdHighlight: MorningBriefHighlightHerd;
  complianceHighlight: MorningBriefHighlightCompliance;
  keyPriorities: string[];
  generatedAt: string;
}

export interface MorningBriefData {
  greeting?: string;
  formattedDate?: string;
  farmName?: string;
  headline: string;
  criticalAlertCount: number;
  weatherSummary: string;
  sprayingStatus?: 'favoravel' | 'atencao' | 'desfavoravel';
  sprayingText?: string;
  financialAlert: string | null;
  totalRevenue?: number;
  totalExpenses?: number;
  netResult?: number;
  herdUpdate: string | null;
  activeAnimals?: number;
  stockingRateUA?: number;
  complianceWarning: string | null;
  expiringDocsCount?: number;
  operationalSummary?: string;
  recommendedFocus: string;
  healthScore?: number;
  healthStatus?: HealthScoreStatus;
  generatedAt: string;
}

// ==========================================
// 4. ATTENTION CENTER ENGINE CONTRACTS
// ==========================================

export interface AttentionItem {
  id: string;
  category: 'compliance' | 'financial' | 'herd' | 'weather' | 'setup';
  severity: 'critical' | 'warning' | 'info' | 'critico' | 'aviso';
  urgencyScore: number; // 0 to 100
  title: string;
  description: string;
  impact: string;
  recommendedAction: string;
  actionUrl: string;
  actionLabel: string;
  detectedAt: string;
  metadata?: Record<string, unknown>;
}

export interface AttentionAlert {
  id: string;
  severity: 'critico' | 'aviso' | 'info';
  category: 'compliance' | 'weather' | 'finance' | 'herd' | 'setup';
  title: string;
  description: string;
  impact: string;
  actionLabel: string;
  actionUrl: string;
  detectedAt: string;
}

// ==========================================
// 5. NEXT BEST ACTION ENGINE CONTRACTS
// ==========================================

export interface NextBestAction {
  id: string;
  category: 'compliance' | 'agronomy' | 'herd' | 'finance' | 'setup';
  priorityScore: number; // 0 to 100
  urgency: 'imediata' | 'alta' | 'media' | 'baixa';
  impactLevel: 'ALTO' | 'MÉDIO' | 'BAIXO';
  title: string;
  what: string;
  why: string;
  impact: string;
  action: string;
  actionLabel: string;
  actionUrl: string;
  estimatedTimeMinutes: number;
}

export interface NextBestActionData {
  id: string;
  category: string;
  priorityScore: number;
  impactLevel?: 'ALTO' | 'MÉDIO' | 'BAIXO';
  title: string;
  what: string;
  why: string;
  impact: string;
  action: string;
  actionUrl: string;
  actionLabel?: string;
  estimatedTimeMinutes?: number;
}

export interface NextBestActionItem {
  id: string;
  score: number;
  impactLevel: 'ALTO' | 'MÉDIO' | 'BAIXO';
  impactClass: 'impact-high' | 'impact-med' | 'impact-low';
  title: string;
  what: string;
  why: string;
  impact: string;
  ctaLabel: string;
  actionUrl: string;
  category: 'agronomy' | 'compliance' | 'finance' | 'herd' | 'setup';
}
