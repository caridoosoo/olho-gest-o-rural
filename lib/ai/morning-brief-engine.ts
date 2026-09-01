/**
 * OLHO Gestão Rural — Agricultural Intelligence: Morning Brief Engine
 * Scope: Computes the daily executive briefing, Farm Health Score (0-100), and operational digest.
 * Grounding: 100% deterministic evaluation of genuine multi-domain farm telemetry.
 */

import { formatarMoeda, formatarDataExtenso } from '@/lib/utils/formatters';
import type {
  FarmIntelligenceContext,
  FarmContextData,
  MorningBrief,
  MorningBriefData,
  HealthScoreStatus,
} from '@/types/copilot.types';

/**
 * Computes time-sensitive greeting in Brazilian Portuguese.
 */
export function getGreeting(date: Date = new Date()): string {
  const hours = date.getHours();
  if (hours >= 5 && hours < 12) return 'Bom dia';
  if (hours >= 12 && hours < 18) return 'Boa tarde';
  return 'Boa noite';
}

/**
 * Generates the full structured Morning Brief from the farm's telemetry context.
 */
export function generateMorningBrief(
  context: FarmIntelligenceContext | FarmContextData,
  now: Date = new Date()
): MorningBrief {
  const { farm, profile, financeSummary, herdMetrics } = context;
  const weather = 'weather' in context && context.weather ? context.weather : 
    ('weatherMetrics' in context && context.weatherMetrics ? context.weatherMetrics : null);

  const documents = 'documents' in context ? context.documents : context.expiringDocuments;
  const producerFirstName = profile?.full_name?.split(' ')[0] || 'Produtor(a)';
  const greeting = `${getGreeting(now)}, ${producerFirstName}!`;
  const dateFormatted = formatarDataExtenso(now);

  // -------------------------------------------------------------
  // 1. COMPLIANCE METRICS & PENALTIES
  // -------------------------------------------------------------
  const expiredDocs = documents.filter((d) => d.status === 'expired');
  const expiring15d = documents.filter(
    (d) => d.status === 'expiring_soon' && (d.daysUntilExpiration ?? 30) <= 15
  );
  const expiring30d = documents.filter(
    (d) => d.status === 'expiring_soon' && (d.daysUntilExpiration ?? 30) <= 30
  );

  const urgentDocNames = [
    ...expiredDocs.map((d) => `${d.document_type} (Vencido)`),
    ...expiring15d.map((d) => `${d.document_type} (${d.daysUntilExpiration}d)`),
  ];

  // -------------------------------------------------------------
  // 2. FINANCIAL HEALTH & CASHFLOW
  // -------------------------------------------------------------
  const totalRev = financeSummary?.totalRevenue || 0;
  const totalExp = financeSummary?.totalExpenses || 0;
  const netResult = financeSummary?.netResult ?? (totalRev - totalExp);

  let cashflowStatus: 'positivo' | 'equilibrado' | 'deficitario' = 'equilibrado';
  if (netResult > 0) {
    cashflowStatus = 'positivo';
  } else if (netResult < 0 && totalExp > 0 && Math.abs(netResult) / totalExp > 0.2) {
    cashflowStatus = 'deficitario';
  }

  // -------------------------------------------------------------
  // 3. HERD & GRAZING TELEMETRY
  // -------------------------------------------------------------
  const totalActive = herdMetrics?.totalActive || 0;
  const stockingRateUA = herdMetrics?.stockingRateUA || 0;

  let stockingStatus: 'adequada' | 'sobrecarga' | 'sublotacao' = 'adequada';
  if (stockingRateUA > 2.0) {
    stockingStatus = 'sobrecarga';
  } else if (stockingRateUA < 0.5 && totalActive > 0) {
    stockingStatus = 'sublotacao';
  }

  // -------------------------------------------------------------
  // 4. WEATHER & SPRAYING TELEMETRY
  // -------------------------------------------------------------
  let sprayingStatus: 'favoravel' | 'atencao' | 'desfavoravel' = 'atencao';
  let sprayingRecommendation = 'Dados meteorológicos não disponíveis.';
  let thiStatus: 'conforto' | 'alerta_leve' | 'estresse_moderado' | 'emergencia' = 'conforto';
  let deltaT = 0;
  let currentTempC = 0;
  let tempMinC = 0;
  let tempMaxC = 0;
  let relativeHumidity = 0;
  let windSpeedKmH = 0;
  let rainProbability = 0;
  let thi = 70;

  if (weather) {
    currentTempC = weather.current.temperatureC;
    tempMinC = weather.forecast[0]?.tempMinC ?? currentTempC - 5;
    tempMaxC = weather.forecast[0]?.tempMaxC ?? currentTempC + 6;
    relativeHumidity = weather.current.relativeHumidity;
    windSpeedKmH = weather.current.windSpeedKmH;
    rainProbability = weather.forecast[0]?.precipitationProbability ?? 0;
    deltaT = weather.current.deltaT;
    thi = weather.current.thermalComfortIndex;

    // Spraying translation
    if (weather.spraying.canSprayNow) {
      sprayingStatus = 'favoravel';
    } else if (weather.spraying.riskLevel === 'critico' || weather.spraying.riskLevel === 'alto') {
      sprayingStatus = 'desfavoravel';
    } else {
      sprayingStatus = 'atencao';
    }
    sprayingRecommendation = weather.spraying.recommendation;

    // THI Comfort
    if (thi < 74) {
      thiStatus = 'conforto';
    } else if (thi < 79) {
      thiStatus = 'alerta_leve';
    } else if (thi < 84) {
      thiStatus = 'estresse_moderado';
    } else {
      thiStatus = 'emergencia';
    }
  }

  // -------------------------------------------------------------
  // 5. FARM HEALTH SCORE (0-100) CALCULATION
  // -------------------------------------------------------------
  let penalties = 0;

  // Penalty: Expired Documents (-25 pts each)
  penalties += expiredDocs.length * 25;

  // Penalty: Documents expiring <= 15 days (-10 pts each)
  penalties += expiring15d.length * 10;

  // Penalty: Cashflow deficit > 20% (-15 pts)
  if (cashflowStatus === 'deficitario') {
    penalties += 15;
  }

  // Penalty: Pasture overgrazing > 2.0 UA/ha (-15 pts)
  if (stockingStatus === 'sobrecarga') {
    penalties += 15;
  }

  // Penalty: Prohibitive weather / thermal emergency (-10 pts)
  if (sprayingStatus === 'desfavoravel' || thiStatus === 'emergencia') {
    penalties += 10;
  }

  // Base score calculation
  let healthScore = Math.max(0, Math.min(100, 100 - penalties));

  // If empty farm state
  if (totalActive === 0 && totalRev === 0 && totalExp === 0 && documents.length === 0) {
    healthScore = 75; // Baseline onboarding score
  }

  let healthStatus: HealthScoreStatus = 'excelente';
  if (healthScore >= 90) {
    healthStatus = 'excelente';
  } else if (healthScore >= 75) {
    healthStatus = 'bom';
  } else if (healthScore >= 50) {
    healthStatus = 'atencao';
  } else {
    healthStatus = 'critico';
  }

  // -------------------------------------------------------------
  // 6. HEADLINE & KEY PRIORITIES
  // -------------------------------------------------------------
  const keyPriorities: string[] = [];

  if (expiredDocs.length > 0) {
    keyPriorities.push(`Renovar imediatamente ${expiredDocs[0].document_type} para evitar bloqueios fiscais.`);
  } else if (expiring15d.length > 0) {
    keyPriorities.push(`Iniciar protocolo de renovação do ${expiring15d[0].document_type} (vence em ${expiring15d[0].daysUntilExpiration} dias).`);
  }

  if (sprayingStatus === 'favoravel') {
    keyPriorities.push('Aproveitar janela agrometeorológica favorável (Delta T ótimo) para aplicações foliares.');
  } else if (sprayingStatus === 'desfavoravel') {
    keyPriorities.push('Suspender aplicações com pulverizador para evitar perda por deriva e evaporação.');
  }

  if (stockingStatus === 'sobrecarga') {
    keyPriorities.push('Realizar rotação emergencial de piquetes para proteger o suporte forrageiro.');
  }

  if (cashflowStatus === 'deficitario') {
    keyPriorities.push('Auditar despesas com insumos e programar recebimentos para restabelecer o caixa.');
  }

  if (keyPriorities.length === 0) {
    keyPriorities.push('Propriedade em plena conformidade. Reconciliar notas fiscais recentes e conferir lotes.');
  }

  let headline = `Operações equilibradas e conformidade em dia na ${farm.name}.`;
  if (healthStatus === 'critico') {
    headline = `Atenção prioritária: ${expiredDocs.length > 0 ? 'Documentos vencidos' : 'Sobrecarga operacional'} requerem intervenção imediata.`;
  } else if (healthStatus === 'atencao') {
    headline = `Monitoramento ativo: Prazos e janelas climáticas demandam acompanhamento hoje.`;
  } else if (sprayingStatus === 'favoravel') {
    headline = `Condições climáticas ideais para pulverização e manejo de campo nesta manhã.`;
  }

  const summaryText = `A **${farm.name}** apresenta índice de saúde operacional de **${healthScore}/100** (${healthStatus.toUpperCase()}). ` +
    `O saldo financeiro atual é de **${formatarMoeda(netResult)}**, com **${totalActive} cabeças** de gado (${stockingRateUA} UA/ha). ` +
    `${weather ? `Na sede, a temperatura é de ${currentTempC}°C com Delta T em ${deltaT}°C.` : 'Coordenadas GPS pendentes para telemetria climática.'}`;

  return {
    greeting,
    producerFirstName,
    farmName: farm.name,
    dateFormatted,
    healthScore,
    healthStatus,
    headline,
    summaryText,
    weatherHighlight: {
      tempMinC,
      tempMaxC,
      currentTempC,
      relativeHumidity,
      windSpeedKmH,
      rainProbability,
      deltaT,
      sprayingStatus,
      sprayingRecommendation,
      thi,
      thiStatus,
    },
    financialHighlight: {
      netResult,
      totalRevenue: totalRev,
      totalExpenses: totalExp,
      cashflowStatus,
    },
    herdHighlight: {
      totalActive,
      stockingRateUA,
      stockingStatus,
      unweighedAnimalsCount: 0,
    },
    complianceHighlight: {
      expiredCount: expiredDocs.length,
      expiring15dCount: expiring15d.length,
      expiring30dCount: expiring30d.length,
      urgentDocNames,
    },
    keyPriorities,
    generatedAt: now.toISOString(),
  };
}

/**
 * Helper to produce legacy/simplified MorningBriefData structure for backward compatibility.
 */
export function generateMorningBriefData(
  context: FarmIntelligenceContext | FarmContextData,
  now: Date = new Date()
): MorningBriefData {
  const full = generateMorningBrief(context, now);

  return {
    greeting: full.greeting,
    formattedDate: full.dateFormatted,
    farmName: full.farmName,
    headline: full.headline,
    criticalAlertCount: full.complianceHighlight.expiredCount + (full.herdHighlight.stockingStatus === 'sobrecarga' ? 1 : 0),
    weatherSummary: full.weatherHighlight.sprayingRecommendation,
    sprayingStatus: full.weatherHighlight.sprayingStatus,
    sprayingText: full.weatherHighlight.sprayingRecommendation,
    financialAlert: full.financialHighlight.cashflowStatus === 'deficitario' ? 'Despesas superaram as receitas no período.' : null,
    totalRevenue: full.financialHighlight.totalRevenue,
    totalExpenses: full.financialHighlight.totalExpenses,
    netResult: full.financialHighlight.netResult,
    herdUpdate: `${full.herdHighlight.totalActive} cab. (${full.herdHighlight.stockingRateUA} UA/ha)`,
    activeAnimals: full.herdHighlight.totalActive,
    stockingRateUA: full.herdHighlight.stockingRateUA,
    complianceWarning: full.complianceHighlight.urgentDocNames.length > 0 ? full.complianceHighlight.urgentDocNames.join(', ') : null,
    expiringDocsCount: full.complianceHighlight.expiredCount + full.complianceHighlight.expiring30dCount,
    operationalSummary: full.summaryText,
    recommendedFocus: full.keyPriorities[0] || 'Acompanhar rotinas operacionais.',
    healthScore: full.healthScore,
    healthStatus: full.healthStatus,
    generatedAt: full.generatedAt,
  };
}
