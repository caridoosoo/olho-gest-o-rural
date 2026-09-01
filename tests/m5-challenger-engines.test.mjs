/**
 * Empirical Challenger Test Suite: Milestone 5 — AI Intelligence Engines & Edge Cases
 * Author: Challenger M5-1
 *
 * Scope:
 * 1. Stress Testing Rate Limiter Sliding Window:
 *    - Burst request saturation (50+ requests, exact window limits)
 *    - Exact 60-second millisecond boundary transitions (t=0, t=59999, t=60000, t=60001)
 *    - Partial multi-epoch sliding window expirations
 *    - Independent tenant/user isolation (Tenant A != Tenant B != User X)
 *    - High-volume memory leak and periodic cleanup / Map pruning stress (5000+ keys)
 *    - Reset and clear mechanics
 *
 * 2. Adversarial Testing Morning Brief Engine:
 *    - Extreme negative cashflows & deficit ratio thresholds
 *    - Extreme agrometeorological inputs (-10°C, 50°C, 100% RH, hurricane winds)
 *    - Missing farm GPS coordinates & null weather telemetry
 *    - Empty livestock herd and zootechnical boundary handling
 *    - Boundary Farm Health Score clamping [0, 100] under heavy penalty cascades
 *    - Portuguese temporal greeting transitions (5h, 12h, 18h) & producer name parsing
 *    - Legacy / UI format converter fidelity
 *
 * 3. Adversarial Testing Attention Center Engine:
 *    - Simultaneous multi-domain critical alerts across compliance, finance, herd, and weather
 *    - Exact document expiration boundary transitions (diffDays < 0, diffDays = 0 (today), 15d, 30d, 31d)
 *    - Multi-domain urgencyScore descending sorting stability
 *    - Onboarding empty-farm alerts & prioritization
 *    - Simplified format converter fidelity
 *
 * 4. Adversarial Testing Next Best Action Engine:
 *    - 4-part structure integrity (WHAT, WHY, IMPACT, ACTION) across all 11 action branches
 *    - Priority score determinism & monotonic ordering
 *    - Pristine optimal farm fallback to default maintenance action
 *    - Empty onboarding farm action sequencing
 *    - UI item mapper class & payload fidelity
 */

import assert from 'node:assert/strict';

// ============================================================================
// 1. IN-MEMORY RATE LIMITER IMPLEMENTATION (Mirroring lib/ai/rate-limiter.ts)
// ============================================================================

class InMemoryRateLimiter {
  constructor(maxRequests = 20, windowMs = 60 * 1000) {
    this.cache = new Map();
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.lastCleanup = Date.now();
  }

  check(identifier, now = Date.now()) {
    this.periodicCleanup(now);

    const record = this.cache.get(identifier) || { timestamps: [] };

    // Prune timestamps older than the sliding window
    const validTimestamps = record.timestamps.filter((ts) => now - ts < this.windowMs);

    if (validTimestamps.length >= this.maxRequests) {
      const oldest = validTimestamps[0];
      const resetMs = Math.max(0, oldest + this.windowMs - now);
      return {
        allowed: false,
        remaining: 0,
        resetMs,
        limit: this.maxRequests,
      };
    }

    // Register current request timestamp
    validTimestamps.push(now);
    this.cache.set(identifier, { timestamps: validTimestamps });

    return {
      allowed: true,
      remaining: this.maxRequests - validTimestamps.length,
      resetMs: this.windowMs,
      limit: this.maxRequests,
    };
  }

  reset(identifier) {
    this.cache.delete(identifier);
  }

  clear() {
    this.cache.clear();
  }

  getCacheSize() {
    return this.cache.size;
  }

  periodicCleanup(now) {
    if (now - this.lastCleanup > this.windowMs * 2) {
      for (const [key, value] of this.cache.entries()) {
        const active = value.timestamps.filter((ts) => now - ts < this.windowMs);
        if (active.length === 0) {
          this.cache.delete(key);
        } else {
          this.cache.set(key, { timestamps: active });
        }
      }
      this.lastCleanup = now;
    }
  }
}

// ============================================================================
// 2. PT-BR FORMATTERS & UTILITIES (Mirroring lib/utils/formatters.ts)
// ============================================================================

function formatarMoeda(valor) {
  if (valor == null || valor === '') return 'R$ 0,00';
  const num = typeof valor === 'number' ? valor : parseFloat(String(valor).replace(/\./g, '').replace(',', '.'));
  const safeNum = isNaN(num) ? 0 : num;
  return safeNum.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatarData(dataIso) {
  if (!dataIso) return '-';
  if (dataIso instanceof Date) {
    if (isNaN(dataIso.getTime())) return '-';
    return dataIso.toLocaleDateString('pt-BR');
  }
  const str = String(dataIso).trim();
  if (!str) return '-';
  const datePart = str.split('T')[0];
  const parts = datePart.split('-');
  if (parts.length === 3) {
    const [ano, mes, dia] = parts;
    if (ano.length === 4 && mes.length <= 2 && dia.length <= 2) {
      return `${dia.padStart(2, '0')}/${mes.padStart(2, '0')}/${ano}`;
    }
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? '-' : d.toLocaleDateString('pt-BR');
}

function formatarDataExtenso(date = new Date()) {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

// ============================================================================
// 3. MORNING BRIEF ENGINE IMPLEMENTATION (Mirroring lib/ai/morning-brief-engine.ts)
// ============================================================================

function getGreeting(date = new Date()) {
  const hours = date.getHours();
  if (hours >= 5 && hours < 12) return 'Bom dia';
  if (hours >= 12 && hours < 18) return 'Boa tarde';
  return 'Boa noite';
}

function generateMorningBrief(context, now = new Date()) {
  const { farm, profile, financeSummary, herdMetrics, weatherMetrics } = context;
  const weather = 'weather' in context && context.weather ? context.weather : weatherMetrics ?? null;
  const documents = 'documents' in context ? context.documents : (context.expiringDocuments || []);

  const producerFirstName = profile?.full_name?.split(' ')[0] || 'Produtor(a)';
  const greeting = `${getGreeting(now)}, ${producerFirstName}!`;
  const dateFormatted = formatarDataExtenso(now);

  // 1. Compliance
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

  // 2. Financial
  const totalRev = financeSummary?.totalRevenue || 0;
  const totalExp = financeSummary?.totalExpenses || 0;
  const netResult = financeSummary?.netResult ?? (totalRev - totalExp);

  let cashflowStatus = 'equilibrado';
  if (netResult > 0) {
    cashflowStatus = 'positivo';
  } else if (netResult < 0 && totalExp > 0 && Math.abs(netResult) / totalExp > 0.2) {
    cashflowStatus = 'deficitario';
  }

  // 3. Herd
  const totalActive = herdMetrics?.totalActive || 0;
  const stockingRateUA = herdMetrics?.stockingRateUA || 0;

  let stockingStatus = 'adequada';
  if (stockingRateUA > 2.0) {
    stockingStatus = 'sobrecarga';
  } else if (stockingRateUA < 0.5 && totalActive > 0) {
    stockingStatus = 'sublotacao';
  }

  // 4. Weather
  let sprayingStatus = 'atencao';
  let sprayingRecommendation = 'Dados meteorológicos não disponíveis.';
  let thiStatus = 'conforto';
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
    tempMinC = weather.forecast[0]?.minTempC ?? currentTempC - 5;
    tempMaxC = weather.forecast[0]?.maxTempC ?? currentTempC + 6;
    relativeHumidity = weather.current.relativeHumidity;
    windSpeedKmH = weather.current.windSpeedKmH;
    rainProbability = weather.forecast[0]?.precipitationProbability ?? 0;
    deltaT = weather.current.deltaT;
    thi = weather.current.thermalComfortIndex;

    if (weather.spraying.canSprayNow) {
      sprayingStatus = 'favoravel';
    } else if (weather.spraying.riskLevel === 'critico' || weather.spraying.riskLevel === 'alto') {
      sprayingStatus = 'desfavoravel';
    } else {
      sprayingStatus = 'atencao';
    }
    sprayingRecommendation = weather.spraying.recommendation;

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

  // 5. Health Score
  let penalties = 0;
  penalties += expiredDocs.length * 25;
  penalties += expiring15d.length * 10;
  if (cashflowStatus === 'deficitario') penalties += 15;
  if (stockingStatus === 'sobrecarga') penalties += 15;
  if (sprayingStatus === 'desfavoravel' || thiStatus === 'emergencia') penalties += 10;

  let healthScore = Math.max(0, Math.min(100, 100 - penalties));

  if (totalActive === 0 && totalRev === 0 && totalExp === 0 && documents.length === 0) {
    healthScore = 75;
  }

  let healthStatus = 'excelente';
  if (healthScore >= 90) healthStatus = 'excelente';
  else if (healthScore >= 75) healthStatus = 'bom';
  else if (healthScore >= 50) healthStatus = 'atencao';
  else healthStatus = 'critico';

  // 6. Priorities & Headline
  const keyPriorities = [];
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

function generateMorningBriefData(context, now = new Date()) {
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

// ============================================================================
// 4. ATTENTION CENTER ENGINE IMPLEMENTATION (Mirroring lib/ai/attention-center-engine.ts)
// ============================================================================

function detectAttentionAlerts(context, now = new Date()) {
  const alerts = [];
  const { farm, financeSummary, herdMetrics, weatherMetrics } = context;
  const weather = 'weather' in context && context.weather ? context.weather : weatherMetrics ?? null;
  const documents = 'documents' in context ? context.documents : (context.expiringDocuments || []);
  const entries = 'entries' in context ? context.entries : [];

  const nowMs = now.getTime();

  // 1. Compliance
  documents.forEach((doc) => {
    if (!doc.expires_on) return;
    const expiresMs = new Date(doc.expires_on).getTime();
    const diffDays = Math.ceil((expiresMs - nowMs) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      alerts.push({
        id: `ac-doc-exp-${doc.id}`,
        category: 'compliance',
        severity: 'critical',
        urgencyScore: 100,
        title: `Documento Vencido: ${doc.document_type}`,
        description: `O documento ${doc.document_type} (${doc.document_number || 'S/N'}) venceu em ${formatarData(doc.expires_on)}.`,
        impact: 'Bloqueio imediato de crédito rural (Pronaf/Pronamp), impedimento na emissão de GTA e risco de embargo fiscal.',
        recommendedAction: 'Regularize o documento ou solicite renovação junto ao órgão competente.',
        actionUrl: '/dashboard/documentos',
        actionLabel: 'Renovar Documento',
        detectedAt: now.toISOString(),
        metadata: { docId: doc.id, documentType: doc.document_type, diffDays },
      });
    } else if (diffDays <= 15) {
      alerts.push({
        id: `ac-doc-soon15-${doc.id}`,
        category: 'compliance',
        severity: 'critical',
        urgencyScore: 85,
        title: `Vencimento Iminente: ${doc.document_type}`,
        description: `O documento ${doc.document_type} expira em ${diffDays} dia(s) (${formatarData(doc.expires_on)}).`,
        impact: 'Risco iminente de descontinuidade operacional e bloqueio de certidões negativas.',
        recommendedAction: 'Protocolar pedido de renovação com urgência.',
        actionUrl: '/dashboard/documentos',
        actionLabel: 'Acessar Documento',
        detectedAt: now.toISOString(),
        metadata: { docId: doc.id, documentType: doc.document_type, diffDays },
      });
    } else if (diffDays <= 30) {
      alerts.push({
        id: `ac-doc-soon30-${doc.id}`,
        category: 'compliance',
        severity: 'warning',
        urgencyScore: 60,
        title: `Vencimento em 30 Dias: ${doc.document_type}`,
        description: `O documento ${doc.document_type} vence em ${diffDays} dias (${formatarData(doc.expires_on)}).`,
        impact: 'Necessidade de agendamento de protocolo para evitar perda do prazo legal.',
        recommendedAction: 'Reunir documentação necessária para entrada no protocolo.',
        actionUrl: '/dashboard/documentos',
        actionLabel: 'Ver Prazos',
        detectedAt: now.toISOString(),
        metadata: { docId: doc.id, documentType: doc.document_type, diffDays },
      });
    }
  });

  // 2. Financial
  const rev = financeSummary?.totalRevenue || 0;
  const exp = financeSummary?.totalExpenses || 0;
  const net = financeSummary?.netResult ?? (rev - exp);

  if (net < -50000) {
    alerts.push({
      id: `ac-fin-def-crit-${farm.id}`,
      category: 'financial',
      severity: 'critical',
      urgencyScore: 80,
      title: 'Déficit Operacional Severo',
      description: `As despesas superam as receitas em ${formatarMoeda(Math.abs(net))} no período consolidado.`,
      impact: 'Descompasso severo de fluxo de caixa exigindo aporte de capital de giro ou reprogramação de passivos.',
      recommendedAction: 'Auditar centros de custo, postergar investimentos não essenciais e antecipar faturamento.',
      actionUrl: '/dashboard/financeiro',
      actionLabel: 'Auditar Finanças',
      detectedAt: now.toISOString(),
      metadata: { net, rev, exp },
    });
  } else if (net < 0 && exp > 0) {
    alerts.push({
      id: `ac-fin-def-warn-${farm.id}`,
      category: 'financial',
      severity: 'warning',
      urgencyScore: 55,
      title: 'Resultado Operacional Negativo',
      description: `Saldo líquido do período em ${formatarMoeda(net)} (Despesas: ${formatarMoeda(exp)} vs Receitas: ${formatarMoeda(rev)}).`,
      impact: 'Consumo de reservas e margem líquida comprimida na safra.',
      recommendedAction: 'Acompanhar relatório de centros de custo e fluxo projetado.',
      actionUrl: '/dashboard/financeiro',
      actionLabel: 'Ver Fluxo de Caixa',
      detectedAt: now.toISOString(),
      metadata: { net, rev, exp },
    });
  } else if (rev === 0 && exp === 0 && entries.length === 0) {
    alerts.push({
      id: `ac-fin-empty-${farm.id}`,
      category: 'setup',
      severity: 'info',
      urgencyScore: 35,
      title: 'Nenhum Lançamento Financeiro',
      description: 'A fazenda ainda não possui notas fiscais ou despesas registradas.',
      impact: 'Impossibilidade de apurar custo da arroba produzida (@) e balanço fiscal.',
      recommendedAction: 'Importe notas fiscais XML da SEFAZ para iniciar a gestão financeira.',
      actionUrl: '/dashboard/lancar-nf',
      actionLabel: 'Lançar Nota Fiscal',
      detectedAt: now.toISOString(),
    });
  }

  // 3. Herd
  const stocking = herdMetrics?.stockingRateUA || 0;
  const activeHeads = herdMetrics?.totalActive || 0;

  if (stocking > 2.5) {
    alerts.push({
      id: `ac-hrd-overload-crit-${farm.id}`,
      category: 'herd',
      severity: 'critical',
      urgencyScore: 90,
      title: 'Sobrecarga Severa de Pastagem',
      description: `Taxa de lotação em ${stocking} UA/ha (acima do limite seguro de 2.0 UA/ha).`,
      impact: 'Rapamento forrageiro acelerado, compactação de solo, degradação da pastagem e perda de peso no gado.',
      recommendedAction: 'Mover lotes para piquetes de alívio ou implementar suplementação no cocho.',
      actionUrl: '/dashboard/smart-map',
      actionLabel: 'Manejar Piquetes',
      detectedAt: now.toISOString(),
      metadata: { stockingRateUA: stocking },
    });
  } else if (stocking > 1.8) {
    alerts.push({
      id: `ac-hrd-overload-warn-${farm.id}`,
      category: 'herd',
      severity: 'warning',
      urgencyScore: 70,
      title: 'Taxa de Lotação Elevada',
      description: `Taxa de lotação em ${stocking} UA/ha próxima da capacidade máxima de suporte.`,
      impact: 'Redução do tempo de descanso dos piquetes em sistema rotacionado.',
      recommendedAction: 'Monitorar altura de entrada e saída do capim nos talhões.',
      actionUrl: '/dashboard/smart-map',
      actionLabel: 'Ver Mapa de Piquetes',
      detectedAt: now.toISOString(),
      metadata: { stockingRateUA: stocking },
    });
  } else if (activeHeads === 0) {
    alerts.push({
      id: `ac-hrd-empty-${farm.id}`,
      category: 'setup',
      severity: 'info',
      urgencyScore: 30,
      title: 'Rebanho Não Cadastrado',
      description: 'Nenhum animal ou lote bovino cadastrado na propriedade.',
      impact: 'Métricas zootécnicas, GMD e taxa de lotação desabilitados.',
      recommendedAction: 'Cadastre os primeiros animais ou lotes para ativar o controle de rebanho.',
      actionUrl: '/dashboard/rebanho',
      actionLabel: 'Cadastrar Animais',
      detectedAt: now.toISOString(),
    });
  }

  // 4. Weather
  if (weather) {
    const { current } = weather;
    if (current.windSpeedKmH > 15 || current.deltaT > 10 || current.deltaT < 2) {
      alerts.push({
        id: `ac-wth-spray-crit-${farm.id}`,
        category: 'weather',
        severity: 'critical',
        urgencyScore: 75,
        title: 'Condição Meteorológica Proibitiva para Pulverização',
        description: `Vento de ${current.windSpeedKmH} km/h e Delta T em ${current.deltaT}°C inviabilizam aplicação foliar segura.`,
        impact: 'Perda de defensivos por evaporação/deriva, contaminação de áreas vizinhas e baixa eficiência biológica.',
        recommendedAction: 'Suspender aplicações de pulverizador até a normalização dos ventos e umidade.',
        actionUrl: '/dashboard/clima',
        actionLabel: 'Ver Telemetria Climática',
        detectedAt: now.toISOString(),
        metadata: { windSpeedKmH: current.windSpeedKmH, deltaT: current.deltaT },
      });
    }

    if (current.thermalComfortIndex >= 84) {
      alerts.push({
        id: `ac-wth-thi-crit-${farm.id}`,
        category: 'weather',
        severity: 'critical',
        urgencyScore: 80,
        title: 'Alerta de Estresse Térmico no Rebanho (THI Elevado)',
        description: `Índice de Conforto Térmico Bovino (THI) em ${current.thermalComfortIndex} (Emergência Térmica).`,
        impact: 'Queda drástica no consumo de matéria seca, prostração, redução de ganho de peso e estresse metabólico.',
        recommendedAction: 'Garantir acesso irrestrito a água limpa fresca e áreas sombreadas nos piquetes.',
        actionUrl: '/dashboard/clima',
        actionLabel: 'Consultar Índice Térmico',
        detectedAt: now.toISOString(),
        metadata: { thi: current.thermalComfortIndex },
      });
    }
  } else {
    alerts.push({
      id: `ac-wth-nogps-${farm.id}`,
      category: 'setup',
      severity: 'info',
      urgencyScore: 40,
      title: 'Coordenadas da Propriedade Pendentes',
      description: 'Latitude e longitude não cadastradas na sede da fazenda.',
      impact: 'Impossibilidade de gerar previsões agrometeorológicas hiperlocais e telemetria de pulverização.',
      recommendedAction: 'Cadastre a localização geográfica para desbloquear o módulo de clima.',
      actionUrl: '/dashboard/localizacao',
      actionLabel: 'Configurar GPS',
      detectedAt: now.toISOString(),
    });
  }

  return alerts.sort((a, b) => b.urgencyScore - a.urgencyScore);
}

function detectAttentionAlertsSimplified(context, now = new Date()) {
  const fullAlerts = detectAttentionAlerts(context, now);
  return fullAlerts.map((a) => {
    let uiSeverity = 'info';
    if (a.severity === 'critical' || a.severity === 'critico') uiSeverity = 'critico';
    else if (a.severity === 'warning' || a.severity === 'aviso') uiSeverity = 'aviso';

    return {
      id: a.id,
      severity: uiSeverity,
      category: a.category === 'financial' ? 'finance' : a.category === 'herd' ? 'herd' : a.category === 'weather' ? 'weather' : a.category === 'setup' ? 'setup' : 'compliance',
      title: a.title,
      description: a.description,
      impact: a.impact,
      actionLabel: a.actionLabel,
      actionUrl: a.actionUrl,
      detectedAt: a.detectedAt,
    };
  });
}

// ============================================================================
// 5. NEXT BEST ACTION ENGINE IMPLEMENTATION (Mirroring lib/ai/next-best-action-engine.ts)
// ============================================================================

function computeNextBestActions(context, now = new Date()) {
  const candidateActions = [];
  const { farm, financeSummary, herdMetrics, weatherMetrics } = context;
  const weather = 'weather' in context && context.weather ? context.weather : weatherMetrics ?? null;
  const documents = 'documents' in context ? context.documents : (context.expiringDocuments || []);
  const entries = 'entries' in context ? context.entries : [];

  const nowMs = now.getTime();

  // 1. Compliance
  const expiredDocs = documents.filter((d) => {
    if (!d.expires_on) return false;
    return new Date(d.expires_on).getTime() < nowMs;
  });

  const expiring15dDocs = documents.filter((d) => {
    if (!d.expires_on) return false;
    const diff = Math.ceil((new Date(d.expires_on).getTime() - nowMs) / (1000 * 60 * 60 * 24));
    return diff >= 0 && diff <= 15;
  });

  if (expiredDocs.length > 0) {
    const topDoc = expiredDocs[0];
    candidateActions.push({
      id: `nba-doc-exp-${topDoc.id}`,
      category: 'compliance',
      priorityScore: 98,
      urgency: 'imediata',
      impactLevel: 'ALTO',
      title: `Regularizar ${topDoc.document_type} Vencido`,
      what: `Renovar e protocolar a atualização do documento ${topDoc.document_type} da fazenda ${farm.name}.`,
      why: `O prazo de validade expirou em ${formatarData(topDoc.expires_on)}, gerando inconformidade legal ativa.`,
      impact: 'Elimina risco de embargo de operações, desbloqueia emissão de GTA e restabelece limite de crédito rural.',
      action: 'Acesse o módulo de documentos, anexe o comprovante atualizado e registre a nova data de validade.',
      actionLabel: 'Regularizar Documento',
      actionUrl: '/dashboard/documentos',
      estimatedTimeMinutes: 15,
    });
  } else if (expiring15dDocs.length > 0) {
    const topDoc = expiring15dDocs[0];
    const diffDays = Math.ceil((new Date(topDoc.expires_on).getTime() - nowMs) / (1000 * 60 * 60 * 24));
    candidateActions.push({
      id: `nba-doc-soon-${topDoc.id}`,
      category: 'compliance',
      priorityScore: 88,
      urgency: 'alta',
      impactLevel: 'ALTO',
      title: `Protocolar Renovação de ${topDoc.document_type}`,
      what: `Iniciar os trâmites de renovação da certidão/licença ${topDoc.document_type}.`,
      why: `Restam apenas ${diffDays} dias para o vencimento (${formatarData(topDoc.expires_on)}).`,
      impact: 'Evita a descontinuidade operacional e garante a manutenção de cadastros bancários e sanitários.',
      action: 'Consulte os requisitos do órgão ambiental/fiscal e envie a solicitação de renovação.',
      actionLabel: 'Acessar Central de Documentos',
      actionUrl: '/dashboard/documentos',
      estimatedTimeMinutes: 20,
    });
  }

  // 2. Weather
  if (weather) {
    const { current, spraying } = weather;

    if (spraying.canSprayNow) {
      candidateActions.push({
        id: `nba-spray-opt-${farm.id}`,
        category: 'agronomy',
        priorityScore: 85,
        urgency: 'alta',
        impactLevel: 'ALTO',
        title: 'Aproveitar Janela Ótima de Pulverização',
        what: 'Realizar aplicação de defensivos, herbicidas ou adubos foliares nos piquetes planejados.',
        why: `Condições meteorológicas ideais detectadas: Temperatura de ${current.temperatureC}°C, Vento de ${current.windSpeedKmH} km/h e Delta T em ${current.deltaT}°C.`,
        impact: 'Máxima absorção do princípio ativo pelas folhas, com taxa de evaporação e deriva inferiores a 3%.',
        action: 'Abra a telemetria climática para conferir a janela horária e mobilize a equipe de pulverização.',
        actionLabel: 'Ver Telemetria de Clima',
        actionUrl: '/dashboard/clima',
        estimatedTimeMinutes: 45,
      });
    } else if (current.windSpeedKmH > 15 || current.deltaT > 10) {
      candidateActions.push({
        id: `nba-spray-pause-${farm.id}`,
        category: 'agronomy',
        priorityScore: 82,
        urgency: 'alta',
        impactLevel: 'ALTO',
        title: 'Pausar Operações de Pulverização Foliar',
        what: 'Interromper imediatamente aplicações de defensivos agrícolas até que as condições se estabilizem.',
        why: `Vento de ${current.windSpeedKmH} km/h ou Delta T elevado (${current.deltaT}°C) causam deriva severa e evaporação acelerada de gotas finas.`,
        impact: 'Economia direta de insumos (evita desperdício de até 40% da calda) e preserva áreas vizinhas e APPs.',
        action: 'Consulte a curva horária de vento no módulo de clima para identificar o próximo horário seguro.',
        actionLabel: 'Ver Horários Favoráveis',
        actionUrl: '/dashboard/clima',
        estimatedTimeMinutes: 10,
      });
    }

    if (current.thermalComfortIndex >= 79) {
      candidateActions.push({
        id: `nba-thi-mitigate-${farm.id}`,
        category: 'herd',
        priorityScore: 79,
        urgency: 'media',
        impactLevel: 'MÉDIO',
        title: 'Mitigar Estresse Térmico no Rebanho Bovino',
        what: 'Verificar bebedouros e disponibilizar sombra nos piquetes com animais em engorda.',
        why: `Índice de Conforto Térmico Bovino (THI) atingiu ${current.thermalComfortIndex}, indicando estresse calórico moderado a severo.`,
        impact: 'Preserva a ingestão de matéria seca diária e evita perdas no ganho médio de peso diário (GMD).',
        action: 'Confira a vazão dos bebedouros e avalie a movimentação dos lotes para áreas sombreadas.',
        actionLabel: 'Ver Alertas de Clima',
        actionUrl: '/dashboard/clima',
        estimatedTimeMinutes: 30,
      });
    }
  }

  // 3. Herd
  const stocking = herdMetrics?.stockingRateUA || 0;
  const totalAnimals = herdMetrics?.totalActive || 0;

  if (stocking > 2.0) {
    candidateActions.push({
      id: `nba-grazing-rot-${farm.id}`,
      category: 'herd',
      priorityScore: 80,
      urgency: 'alta',
      impactLevel: 'ALTO',
      title: 'Executar Rodízio de Piquetes por Sobrecarga',
      what: 'Transferir lotes de gado para piquetes em descanso forrageiro.',
      why: `Taxa de lotação atual de ${stocking} UA/ha supera a capacidade de suporte ideal em pastejo contínuo.`,
      impact: 'Protege a rebrota do capim, previne a degradação de solo e assegura forragem de alta digestibilidade.',
      action: 'Consulte o Mapa Inteligente de Piquetes para planejar a rotação para o próximo talhão.',
      actionLabel: 'Abrir Mapa de Piquetes',
      actionUrl: '/dashboard/smart-map',
      estimatedTimeMinutes: 40,
    });
  } else if (totalAnimals === 0) {
    candidateActions.push({
      id: `nba-herd-onboarding-${farm.id}`,
      category: 'setup',
      priorityScore: 60,
      urgency: 'media',
      impactLevel: 'MÉDIO',
      title: 'Cadastrar Lotes e Animais do Rebanho',
      what: 'Registrar os primeiros animais com brinco, categoria zootécnica e peso inicial.',
      why: 'O módulo de pecuária ainda não possui animais ativos vinculados a esta propriedade.',
      impact: 'Habilita o cálculo automático de UA/ha, projeção de abate e ganho médio diário (GMD).',
      action: 'Acesse o cadastro de rebanho e adicione os lotes da fazenda.',
      actionLabel: 'Cadastrar Animais',
      actionUrl: '/dashboard/rebanho',
      estimatedTimeMinutes: 20,
    });
  }

  // 4. Finance
  const rev = financeSummary?.totalRevenue || 0;
  const exp = financeSummary?.totalExpenses || 0;
  const net = financeSummary?.netResult ?? (rev - exp);

  if (net < 0 && exp > 0) {
    const topCat = financeSummary?.topCategories?.[0]?.category_name || 'insumos';
    candidateActions.push({
      id: `nba-fin-audit-${farm.id}`,
      category: 'finance',
      priorityScore: 72,
      urgency: 'media',
      impactLevel: 'ALTO',
      title: 'Auditar Despesas Operacionais em Déficit',
      what: `Revisar os lançamentos da categoria ${topCat} e renegociar prazos de pagamento.`,
      why: `Déficit operacional acumulado de ${formatarMoeda(Math.abs(net))} no período analisado.`,
      impact: 'Estabiliza a liquidez do fluxo de caixa e evita captação de crédito emergencial a juros elevados.',
      action: 'Analise o extrato detalhado por categorias e ajuste o fluxo de compras.',
      actionLabel: 'Ver Painel Financeiro',
      actionUrl: '/dashboard/financeiro',
      estimatedTimeMinutes: 30,
    });
  } else if (entries.length === 0) {
    candidateActions.push({
      id: `nba-fin-onboarding-${farm.id}`,
      category: 'setup',
      priorityScore: 65,
      urgency: 'media',
      impactLevel: 'MÉDIO',
      title: 'Importar Notas Fiscais Eletrônicas (NF-e)',
      what: 'Fazer o upload de arquivos XML emitidos pela SEFAZ.',
      why: 'Nenhuma nota fiscal foi lançada no período, impossibilitando apuração de custos fiscais.',
      impact: 'Classificação automática em 27 contas rurais e apuração exata do custo por arroba (@).',
      action: 'Arraste os arquivos XML para o formulário de importação rápida.',
      actionLabel: 'Lançar Nota Fiscal',
      actionUrl: '/dashboard/lancar-nf',
      estimatedTimeMinutes: 15,
    });
  }

  // 5. GPS / Property Metadata
  if (!farm.latitude || !farm.longitude) {
    candidateActions.push({
      id: `nba-gps-setup-${farm.id}`,
      category: 'setup',
      priorityScore: 55,
      urgency: 'baixa',
      impactLevel: 'MÉDIO',
      title: 'Configurar Coordenadas Geográficas da Fazenda',
      what: 'Cadastrar latitude e longitude oficiais da sede da propriedade.',
      why: 'A telemetria de agrometeorologia hiperlocal depende da localização precisa da fazenda.',
      impact: 'Desbloqueia previsões climáticas com algoritmo Delta T da Embrapa e alertas de chuva.',
      action: 'Acesse a tela de localização e insira as coordenadas GPS da sede.',
      actionLabel: 'Configurar Localização',
      actionUrl: '/dashboard/localizacao',
      estimatedTimeMinutes: 10,
    });
  }

  // Default
  if (candidateActions.length === 0) {
    candidateActions.push({
      id: `nba-default-opt-${farm.id}`,
      category: 'agronomy',
      priorityScore: 40,
      urgency: 'baixa',
      impactLevel: 'BAIXO',
      title: 'Revisar Relatórios e Balanço Mensal',
      what: 'Gerar relatório consolidado de receitas e despesas e conferir movimentações.',
      why: 'Todas as operações, conformidades e janelas climáticas estão sob controle e sem pendências.',
      impact: 'Mantém o banco de dados da propriedade perfeitamente sincronizado para decisões futuras.',
      action: 'Exporte o relatório financeiro seguro para arquivamento ou contabilidade.',
      actionLabel: 'Gerar Relatório',
      actionUrl: '/dashboard/relatorios',
      estimatedTimeMinutes: 15,
    });
  }

  return candidateActions.sort((a, b) => b.priorityScore - a.priorityScore);
}

function computeNextBestActionItems(context, now = new Date()) {
  const actions = computeNextBestActions(context, now);
  return actions.map((a) => {
    let impactClass = 'impact-med';
    if (a.impactLevel === 'ALTO') impactClass = 'impact-high';
    else if (a.impactLevel === 'BAIXO') impactClass = 'impact-low';

    return {
      id: a.id,
      score: a.priorityScore,
      impactLevel: a.impactLevel,
      impactClass,
      title: a.title,
      what: a.what,
      why: a.why,
      impact: a.impact,
      ctaLabel: a.actionLabel,
      actionUrl: a.actionUrl,
      category: a.category,
    };
  });
}

// ============================================================================
// ADVERSARIAL CHALLENGER TEST SUITE EXECUTION
// ============================================================================

let totalAssertions = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✅ PASS: ${name}`);
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}`);
    console.error(err);
    throw err;
  }
}

function check(val, msg) {
  totalAssertions++;
  assert.ok(val, msg);
}

function checkEqual(actual, expected, msg) {
  totalAssertions++;
  assert.strictEqual(actual, expected, msg);
}

console.log('🚀 Starting Milestone 5 Challenger Empirical Test Harness...\n');

// ----------------------------------------------------------------------------
// SUITE 1: RATE LIMITER SLIDING WINDOW STRESS & ADVERSARIAL
// ----------------------------------------------------------------------------
console.log('📦 SUITE 1: InMemoryRateLimiter Sliding Window & Stress Tests');

test('RL-01: Burst saturation beyond maxRequests (50 rapid requests)', () => {
  const limiter = new InMemoryRateLimiter(20, 60000);
  const t0 = 1000000;

  for (let i = 1; i <= 20; i++) {
    const res = limiter.check('burst-user', t0 + i * 5);
    checkEqual(res.allowed, true, `Req ${i} must be allowed`);
    checkEqual(res.remaining, 20 - i, `Remaining must decrease to ${20 - i}`);
    checkEqual(res.limit, 20);
  }

  // 30 subsequent requests must ALL be blocked
  for (let j = 21; j <= 50; j++) {
    const blocked = limiter.check('burst-user', t0 + j * 5);
    checkEqual(blocked.allowed, false, `Req ${j} must be blocked`);
    checkEqual(blocked.remaining, 0);
    check(blocked.resetMs > 0, 'resetMs must be > 0');
  }
});

test('RL-02: Exact millisecond 60s window boundary transitions', () => {
  const limiter = new InMemoryRateLimiter(5, 60000);
  const t0 = 100000;

  // 5 requests at t=100000
  for (let i = 0; i < 5; i++) {
    limiter.check('boundary-user', t0);
  }

  // 1ms before 60s expiration: t0 + 59999ms -> STILL BLOCKED
  const resBefore = limiter.check('boundary-user', t0 + 59999);
  checkEqual(resBefore.allowed, false, 't0 + 59999ms must still be rate limited');
  checkEqual(resBefore.resetMs, 1, 'resetMs at t=59999 must be exactly 1ms');

  // Exact 60s boundary: t0 + 60000ms -> EXPIRED (now - ts < 60000 is 60000 < 60000 => false)
  const resExact = limiter.check('boundary-user', t0 + 60000);
  checkEqual(resExact.allowed, true, 't0 + 60000ms must be allowed');
  checkEqual(resExact.remaining, 4, 'Remaining should be 4');

  // 1ms after 60s boundary: t0 + 60001ms -> ALLOWED
  const resAfter = limiter.check('boundary-user', t0 + 60001);
  checkEqual(resAfter.allowed, true, 't0 + 60001ms must be allowed');
  checkEqual(resAfter.remaining, 3, 'Remaining should be 3');
});

test('RL-03: Staggered multi-epoch sliding window partial expiration', () => {
  const limiter = new InMemoryRateLimiter(10, 60000);
  const t0 = 2000000;

  // 5 requests at t0
  for (let i = 0; i < 5; i++) limiter.check('stagger-user', t0);

  // 5 requests at t0 + 30000ms
  for (let i = 0; i < 5; i++) limiter.check('stagger-user', t0 + 30000);

  // At t0 + 45000ms (10 total requests in window), 11th request must fail
  const blocked = limiter.check('stagger-user', t0 + 45000);
  checkEqual(blocked.allowed, false, 'Must be blocked at 10 requests');
  checkEqual(blocked.resetMs, t0 + 60000 - (t0 + 45000), 'resetMs should be 15000ms for first cohort');

  // At t0 + 60000ms, first 5 requests expire. 5 requests remain.
  // We can make exactly 5 new requests
  for (let k = 1; k <= 5; k++) {
    const allowed = limiter.check('stagger-user', t0 + 60000);
    checkEqual(allowed.allowed, true, `Staggered grant ${k} must be allowed`);
  }

  // 6th request at t0 + 60000 must fail because 5 from t0+30000 + 5 from t0+60000 = 10
  const blocked2 = limiter.check('stagger-user', t0 + 60000);
  checkEqual(blocked2.allowed, false, 'Must be blocked once 10 slots filled again');
  checkEqual(blocked2.resetMs, (t0 + 30000) + 60000 - (t0 + 60000), 'resetMs should now target 2nd cohort (30000ms)');
});

test('RL-04: Strict tenant / key isolation under load', () => {
  const limiter = new InMemoryRateLimiter(2, 60000);
  const t0 = 500000;

  // Exhaust tenant-A
  limiter.check('org_tenant_A', t0);
  limiter.check('org_tenant_A', t0);
  checkEqual(limiter.check('org_tenant_A', t0).allowed, false);

  // Tenant-B and Tenant-C must have full quota
  checkEqual(limiter.check('org_tenant_B', t0).allowed, true);
  checkEqual(limiter.check('org_tenant_B', t0).allowed, true);
  checkEqual(limiter.check('org_tenant_B', t0).allowed, false);

  checkEqual(limiter.check('org_tenant_C', t0).allowed, true);
  checkEqual(limiter.check('user_admin_1', t0).allowed, true);
});

test('RL-05: Memory leak prevention & Map pruning under 5000 ephemeral keys', () => {
  const limiter = new InMemoryRateLimiter(20, 60000);
  const t0 = 1000000;

  // Insert 5000 unique ephemeral tenant keys at t0
  for (let i = 0; i < 5000; i++) {
    limiter.check(`ephemeral-tenant-${i}`, t0);
  }
  checkEqual(limiter.getCacheSize(), 5000, 'Cache must contain 5000 keys');

  // Advance time past 2 * windowMs (t0 + 120001ms)
  // Check on new key triggers periodicCleanup
  const newRes = limiter.check('active-survivor-key', t0 + 120001);
  checkEqual(newRes.allowed, true);

  // All 5000 old keys had timestamps older than 60s, so they must be completely pruned
  checkEqual(limiter.getCacheSize(), 1, 'Cache must be pruned down to 1 active key');
});

test('RL-06: Individual key reset and global clear operations', () => {
  const limiter = new InMemoryRateLimiter(2, 60000);
  const t0 = 10000;

  limiter.check('key-1', t0);
  limiter.check('key-1', t0);
  limiter.check('key-2', t0);

  checkEqual(limiter.check('key-1', t0).allowed, false);
  checkEqual(limiter.check('key-2', t0).allowed, true);

  // Reset key-1 only
  limiter.reset('key-1');
  checkEqual(limiter.check('key-1', t0).allowed, true, 'key-1 should be refreshed');
  checkEqual(limiter.check('key-2', t0).allowed, false, 'key-2 should still be blocked');

  // Clear all
  limiter.clear();
  checkEqual(limiter.getCacheSize(), 0);
  checkEqual(limiter.check('key-2', t0).allowed, true, 'key-2 refreshed after clear');
});

// ----------------------------------------------------------------------------
// SUITE 2: MORNING BRIEF ADVERSARIAL INPUTS & BOUNDARY TESTING
// ----------------------------------------------------------------------------
console.log('\n📦 SUITE 2: MorningBriefEngine Adversarial & Boundary Tests');

const baseFarm = { id: 'farm-adversarial-1', name: 'Fazenda Terra Brava', organization_id: 'org-1' };
const baseProfile = { full_name: 'Antônio Silveira de Paula' };

test('MB-01: Severe financial deficit (-R$ 500.000,00) triggers deficitario and penalties', () => {
  const context = {
    farm: baseFarm,
    profile: baseProfile,
    financeSummary: {
      totalRevenue: 100000,
      totalExpenses: 600000,
      netResult: -500000,
      monthlyFlow: [],
      topCategories: [{ category_name: 'Insumos', total: 400000 }],
    },
    herdMetrics: { totalActive: 150, stockingRateUA: 1.2, distribution: [] },
    weatherMetrics: null,
    expiringDocuments: [],
  };

  const brief = generateMorningBrief(context, new Date('2026-09-01T08:00:00'));
  checkEqual(brief.financialHighlight.cashflowStatus, 'deficitario');
  checkEqual(brief.financialHighlight.netResult, -500000);
  check(brief.healthScore <= 85, 'Health score must have -15 penalty for deficit');
  check(brief.keyPriorities.some((p) => p.includes('Auditar despesas')), 'Must include financial priority');
});

test('MB-02: Extreme weather (-10°C, 50°C, thermal emergency, prohibitive spraying)', () => {
  // Freezing extreme
  const coldContext = {
    farm: baseFarm,
    profile: baseProfile,
    financeSummary: { totalRevenue: 50000, totalExpenses: 30000, netResult: 20000 },
    herdMetrics: { totalActive: 80, stockingRateUA: 1.0 },
    weatherMetrics: {
      current: { temperatureC: -10, relativeHumidity: 95, windSpeedKmH: 28, deltaT: 0.5, thermalComfortIndex: 35 },
      forecast: [{ minTempC: -15, maxTempC: -5, precipitationProbability: 80 }],
      spraying: { canSprayNow: false, riskLevel: 'critico', recommendation: 'Risco severo de congelamento e vento proibitivo.' },
    },
    expiringDocuments: [],
  };

  const coldBrief = generateMorningBrief(coldContext, new Date('2026-09-01T06:00:00'));
  checkEqual(coldBrief.weatherHighlight.sprayingStatus, 'desfavoravel');
  checkEqual(coldBrief.weatherHighlight.currentTempC, -10);
  check(coldBrief.keyPriorities.some((p) => p.includes('Suspender aplicações')), 'Must prioritize spraying suspension');

  // Heatwave extreme with THI 88 (Emergência)
  const heatContext = {
    ...coldContext,
    weatherMetrics: {
      current: { temperatureC: 42, relativeHumidity: 70, windSpeedKmH: 5, deltaT: 8.5, thermalComfortIndex: 88 },
      forecast: [{ minTempC: 28, maxTempC: 44, precipitationProbability: 10 }],
      spraying: { canSprayNow: false, riskLevel: 'alto', recommendation: 'Delta T elevado e estresse térmico animal.' },
    },
  };

  const heatBrief = generateMorningBrief(heatContext, new Date('2026-09-01T14:00:00'));
  checkEqual(heatBrief.weatherHighlight.thiStatus, 'emergencia');
  checkEqual(heatBrief.weatherHighlight.thi, 88);
});

test('MB-03: Missing GPS coordinates / null weather gracefully handled', () => {
  const context = {
    farm: { id: 'farm-nogps', name: 'Fazenda Sem GPS', organization_id: 'org-1', latitude: null, longitude: null },
    profile: baseProfile,
    financeSummary: { totalRevenue: 10000, totalExpenses: 5000, netResult: 5000 },
    herdMetrics: { totalActive: 40, stockingRateUA: 0.8 },
    weatherMetrics: null,
    expiringDocuments: [],
  };

  const brief = generateMorningBrief(context, new Date('2026-09-01T09:00:00'));
  check(brief.summaryText.includes('Coordenadas GPS pendentes'), 'Summary text must state GPS pending');
  checkEqual(brief.weatherHighlight.sprayingRecommendation, 'Dados meteorológicos não disponíveis.');
  checkEqual(brief.weatherHighlight.currentTempC, 0);
});

test('MB-04: Empty livestock herd and zootechnical boundary safety', () => {
  const context = {
    farm: baseFarm,
    profile: baseProfile,
    financeSummary: { totalRevenue: 1000, totalExpenses: 500, netResult: 500 },
    herdMetrics: { totalActive: 0, stockingRateUA: 0 },
    weatherMetrics: null,
    expiringDocuments: [],
  };

  const brief = generateMorningBrief(context, new Date('2026-09-01T08:00:00'));
  checkEqual(brief.herdHighlight.totalActive, 0);
  checkEqual(brief.herdHighlight.stockingStatus, 'adequada', '0 animals should not trigger sublotacao false alarm');
  check(brief.summaryText.includes('0 cabeças de gado'), 'Must accurately state 0 cabeças');
});

test('MB-05: Farm Health Score clamped [0, 100] under extreme penalties cascade', () => {
  const massivePenaltyContext = {
    farm: baseFarm,
    profile: baseProfile,
    financeSummary: { totalRevenue: 0, totalExpenses: 200000, netResult: -200000 }, // -15
    herdMetrics: { totalActive: 300, stockingRateUA: 3.5 }, // -15
    weatherMetrics: {
      current: { temperatureC: 38, relativeHumidity: 80, windSpeedKmH: 25, deltaT: 9.0, thermalComfortIndex: 88 }, // -10
      forecast: [],
      spraying: { canSprayNow: false, riskLevel: 'critico', recommendation: 'Critico' },
    },
    expiringDocuments: [
      { id: '1', document_type: 'CAR', status: 'expired' }, // -25
      { id: '2', document_type: 'ITR', status: 'expired' }, // -25
      { id: '3', document_type: 'CCIR', status: 'expired' }, // -25
      { id: '4', document_type: 'Licença', status: 'expired' }, // -25
      { id: '5', document_type: 'Outorga', status: 'expired' }, // -25
      { id: '6', document_type: 'GTA', status: 'expiring_soon', daysUntilExpiration: 5 }, // -10
      { id: '7', document_type: 'Certidão', status: 'expiring_soon', daysUntilExpiration: 10 }, // -10
    ], // docs penalty = 145 -> total penalties = 185
  };

  const brief = generateMorningBrief(massivePenaltyContext, new Date('2026-09-01T10:00:00'));
  checkEqual(brief.healthScore, 0, 'Score must be clamped strictly at 0 (never negative)');
  checkEqual(brief.healthStatus, 'critico');

  // Empty onboarding farm check
  const emptyContext = {
    farm: baseFarm,
    profile: baseProfile,
    financeSummary: { totalRevenue: 0, totalExpenses: 0, netResult: 0 },
    herdMetrics: { totalActive: 0, stockingRateUA: 0 },
    weatherMetrics: null,
    expiringDocuments: [],
  };
  const emptyBrief = generateMorningBrief(emptyContext, new Date('2026-09-01T10:00:00'));
  checkEqual(emptyBrief.healthScore, 75, 'Empty onboarding farm baseline is 75');
  checkEqual(emptyBrief.healthStatus, 'bom');
});

test('MB-06: Portuguese temporal greeting transitions & name parser', () => {
  checkEqual(getGreeting(new Date('2026-09-01T04:59:59')), 'Boa noite');
  checkEqual(getGreeting(new Date('2026-09-01T05:00:00')), 'Bom dia');
  checkEqual(getGreeting(new Date('2026-09-01T11:59:59')), 'Bom dia');
  checkEqual(getGreeting(new Date('2026-09-01T12:00:00')), 'Boa tarde');
  checkEqual(getGreeting(new Date('2026-09-01T17:59:59')), 'Boa tarde');
  checkEqual(getGreeting(new Date('2026-09-01T18:00:00')), 'Boa noite');
  checkEqual(getGreeting(new Date('2026-09-01T23:59:59')), 'Boa noite');

  // Producer name parsing
  const briefNullProfile = generateMorningBrief({ farm: baseFarm, profile: null, expiringDocuments: [] });
  check(briefNullProfile.greeting.includes('Produtor(a)'), 'Null profile defaults to Produtor(a)');

  const briefFullName = generateMorningBrief({ farm: baseFarm, profile: { full_name: 'Rodrigo Mendonça Prado' }, expiringDocuments: [] });
  check(briefFullName.greeting.includes('Rodrigo'), 'First name extracted correctly');
});

test('MB-07: Legacy / UI converter generateMorningBriefData fidelity', () => {
  const context = {
    farm: baseFarm,
    profile: baseProfile,
    financeSummary: { totalRevenue: 150000, totalExpenses: 50000, netResult: 100000 },
    herdMetrics: { totalActive: 120, stockingRateUA: 1.1 },
    weatherMetrics: null,
    expiringDocuments: [{ id: '1', document_type: 'CAR', status: 'expired' }],
  };

  const uiData = generateMorningBriefData(context, new Date('2026-09-01T08:00:00'));
  checkEqual(uiData.farmName, 'Fazenda Terra Brava');
  checkEqual(uiData.netResult, 100000);
  checkEqual(uiData.criticalAlertCount, 1);
  check(uiData.complianceWarning.includes('CAR (Vencido)'), 'Compliance warning contains expired doc');
  checkEqual(typeof uiData.healthScore, 'number');
});

// ----------------------------------------------------------------------------
// SUITE 3: ATTENTION CENTER ADVERSARIAL RISK DETECTION & SORTING
// ----------------------------------------------------------------------------
console.log('\n📦 SUITE 3: AttentionCenterEngine Adversarial Risk Detection & Sorting');

test('AC-01: Multi-domain simultaneous critical alerts with strictly stable descending urgency', () => {
  const now = new Date('2026-09-01T12:00:00Z');
  const context = {
    farm: baseFarm,
    financeSummary: { totalRevenue: 20000, totalExpenses: 150000, netResult: -130000 }, // Severe deficit -> score 80
    herdMetrics: { totalActive: 500, stockingRateUA: 3.2 }, // Severe overgrazing -> score 90
    weatherMetrics: {
      current: { temperatureC: 36, relativeHumidity: 75, windSpeedKmH: 22, deltaT: 11.2, thermalComfortIndex: 86 }, // Spray crit -> 75, THI crit -> 80
      forecast: [],
      spraying: { canSprayNow: false, riskLevel: 'critico' },
    },
    documents: [
      { id: 'doc-1', document_type: 'CAR', expires_on: '2026-08-15', status: 'expired' }, // Expired -> score 100
      { id: 'doc-2', document_type: 'GTA', expires_on: '2026-09-05', status: 'expiring_soon' }, // Expiring in 4d -> score 85
      { id: 'doc-3', document_type: 'CCIR', expires_on: '2026-09-25', status: 'expiring_soon' }, // Expiring in 24d -> score 60
    ],
    entries: [{ id: 'e1' }],
  };

  const alerts = detectAttentionAlerts(context, now);

  checkEqual(alerts.length, 7, 'Must detect 7 active alerts across all domains');

  // Verify descending urgencyScore ordering
  for (let i = 0; i < alerts.length - 1; i++) {
    check(
      alerts[i].urgencyScore >= alerts[i + 1].urgencyScore,
      `Alert #${i} (score ${alerts[i].urgencyScore}) must be >= Alert #${i + 1} (score ${alerts[i + 1].urgencyScore})`
    );
  }

  // Check top items
  checkEqual(alerts[0].urgencyScore, 100, 'Top alert must be expired CAR (100)');
  checkEqual(alerts[0].category, 'compliance');
  checkEqual(alerts[1].urgencyScore, 90, 'Second alert must be pasture overgrazing (90)');
  checkEqual(alerts[1].category, 'herd');

  // Check structure integrity
  alerts.forEach((alert) => {
    check(alert.id && alert.id.length > 0, 'Alert must have id');
    check(alert.title && alert.title.length > 0, 'Alert must have title');
    check(alert.description && alert.description.length > 0, 'Alert must have description');
    check(alert.impact && alert.impact.length > 0, 'Alert must have impact');
    check(alert.recommendedAction && alert.recommendedAction.length > 0, 'Alert must have recommendedAction');
    check(alert.actionUrl && alert.actionUrl.startsWith('/dashboard/'), 'actionUrl must start with /dashboard/');
    check(alert.actionLabel && alert.actionLabel.length > 0, 'Alert must have actionLabel');
  });
});

test('AC-02: Document expiration boundary days (diffDays < 0, = 0, 15, 30, 31)', () => {
  const now = new Date('2026-09-01T12:00:00Z');
  const docs = [
    { id: 'd-exp', document_type: 'CAR', expires_on: '2026-08-31', status: 'expired' }, // diff -1d -> 100
    { id: 'd-today', document_type: 'GTA', expires_on: '2026-09-01', status: 'expiring_soon' }, // diff 0d (today) -> 85
    { id: 'd-15d', document_type: 'Outorga', expires_on: '2026-09-16', status: 'expiring_soon' }, // diff 15d -> 85
    { id: 'd-16d', document_type: 'CCIR', expires_on: '2026-09-17', status: 'expiring_soon' }, // diff 16d -> 60
    { id: 'd-30d', document_type: 'Licença', expires_on: '2026-10-01', status: 'expiring_soon' }, // diff 30d -> 60
    { id: 'd-31d', document_type: 'ITR', expires_on: '2026-10-02', status: 'valid' }, // diff 31d -> NO ALERT
  ];

  const context = {
    farm: baseFarm,
    financeSummary: { totalRevenue: 100, totalExpenses: 50, netResult: 50 },
    herdMetrics: { totalActive: 10, stockingRateUA: 1.0 },
    weatherMetrics: null,
    documents: docs,
    entries: [{ id: '1' }],
  };

  const alerts = detectAttentionAlerts(context, now);
  const docAlerts = alerts.filter((a) => a.category === 'compliance');

  checkEqual(docAlerts.length, 5, 'Exactly 5 document alerts should be triggered (31d ignored)');
  checkEqual(docAlerts[0].id, 'ac-doc-exp-d-exp');
  checkEqual(docAlerts[0].urgencyScore, 100);
  checkEqual(docAlerts[1].id, 'ac-doc-soon15-d-today');
  checkEqual(docAlerts[1].urgencyScore, 85);
  checkEqual(docAlerts[2].id, 'ac-doc-soon15-d-15d');
  checkEqual(docAlerts[2].urgencyScore, 85);
  checkEqual(docAlerts[3].id, 'ac-doc-soon30-d-16d');
  checkEqual(docAlerts[3].urgencyScore, 60);
  checkEqual(docAlerts[4].id, 'ac-doc-soon30-d-30d');
  checkEqual(docAlerts[4].urgencyScore, 60);
});

test('AC-03: Onboarding & empty farm setup alerts', () => {
  const emptyContext = {
    farm: { id: 'farm-new', name: 'Nova Fazenda', latitude: null, longitude: null },
    financeSummary: { totalRevenue: 0, totalExpenses: 0, netResult: 0 },
    herdMetrics: { totalActive: 0, stockingRateUA: 0 },
    weatherMetrics: null,
    documents: [],
    entries: [],
  };

  const alerts = detectAttentionAlerts(emptyContext);
  checkEqual(alerts.length, 3, 'Must have 3 setup alerts');
  checkEqual(alerts[0].id, 'ac-wth-nogps-farm-new');
  checkEqual(alerts[0].urgencyScore, 40);
  checkEqual(alerts[1].id, 'ac-fin-empty-farm-new');
  checkEqual(alerts[1].urgencyScore, 35);
  checkEqual(alerts[2].id, 'ac-hrd-empty-farm-new');
  checkEqual(alerts[2].urgencyScore, 30);
});

test('AC-04: detectAttentionAlertsSimplified format mapping fidelity', () => {
  const context = {
    farm: baseFarm,
    financeSummary: { totalRevenue: 1000, totalExpenses: 80000, netResult: -79000 },
    herdMetrics: { totalActive: 50, stockingRateUA: 2.8 },
    weatherMetrics: null,
    documents: [{ id: 'doc-1', document_type: 'CAR', expires_on: '2026-08-01', status: 'expired' }],
    entries: [{ id: 'e1' }],
  };

  const simplified = detectAttentionAlertsSimplified(context);
  checkEqual(simplified[0].severity, 'critico');
  checkEqual(simplified[0].category, 'compliance');
  checkEqual(simplified[1].severity, 'critico');
  checkEqual(simplified[1].category, 'herd');
  checkEqual(simplified[2].severity, 'critico');
  checkEqual(simplified[2].category, 'finance');
});

// ----------------------------------------------------------------------------
// SUITE 4: NEXT BEST ACTION PRESCRIPTIVE 4-PART INTEGRITY & SCORING
// ----------------------------------------------------------------------------
console.log('\n📦 SUITE 4: NextBestActionEngine 4-Part Structure & Determinism');

test('NBA-01: 4-part structure (WHAT, WHY, IMPACT, ACTION) integrity across all 11 action branches', () => {
  const scenarios = [
    // 1. Expired doc
    {
      context: { farm: baseFarm, documents: [{ id: '1', document_type: 'CAR', expires_on: '2026-08-01' }], entries: [{ id: '1' }] },
      expectedCategory: 'compliance',
      expectedScore: 98,
    },
    // 2. Expiring 15d doc
    {
      context: { farm: baseFarm, documents: [{ id: '1', document_type: 'GTA', expires_on: '2026-09-08' }], entries: [{ id: '1' }] },
      now: new Date('2026-09-01T12:00:00Z'),
      expectedCategory: 'compliance',
      expectedScore: 88,
    },
    // 3. Spraying optimal window
    {
      context: {
        farm: { ...baseFarm, latitude: -10, longitude: -48 },
        weather: { current: { temperatureC: 24, windSpeedKmH: 8, deltaT: 4.5, thermalComfortIndex: 70 }, spraying: { canSprayNow: true } },
        documents: [],
        entries: [{ id: '1' }],
      },
      expectedCategory: 'agronomy',
      expectedScore: 85,
    },
    // 4. Spraying pause / adverse
    {
      context: {
        farm: { ...baseFarm, latitude: -10, longitude: -48 },
        weather: { current: { temperatureC: 34, windSpeedKmH: 22, deltaT: 11.0, thermalComfortIndex: 72 }, spraying: { canSprayNow: false } },
        documents: [],
        entries: [{ id: '1' }],
      },
      expectedCategory: 'agronomy',
      expectedScore: 82,
    },
    // 5. Grazing overload
    {
      context: { farm: baseFarm, herdMetrics: { totalActive: 100, stockingRateUA: 2.8 }, documents: [], entries: [{ id: '1' }] },
      expectedCategory: 'herd',
      expectedScore: 80,
    },
    // 6. THI bovine heat stress
    {
      context: {
        farm: { ...baseFarm, latitude: -10, longitude: -48 },
        weather: { current: { temperatureC: 37, windSpeedKmH: 5, deltaT: 5.0, thermalComfortIndex: 82 }, spraying: { canSprayNow: false } },
        documents: [],
        entries: [{ id: '1' }],
      },
      expectedCategory: 'herd',
      expectedScore: 79,
    },
    // 7. Financial deficit audit
    {
      context: { farm: baseFarm, financeSummary: { totalRevenue: 10000, totalExpenses: 40000, netResult: -30000 }, documents: [], entries: [{ id: '1' }] },
      expectedCategory: 'finance',
      expectedScore: 72,
    },
    // 8. NF-e import onboarding
    {
      context: { farm: baseFarm, documents: [], entries: [] },
      expectedCategory: 'setup',
      expectedScore: 65,
    },
    // 9. Herd onboarding
    {
      context: { farm: baseFarm, herdMetrics: { totalActive: 0, stockingRateUA: 0 }, documents: [], entries: [{ id: '1' }] },
      expectedCategory: 'setup',
      expectedScore: 60,
    },
    // 10. GPS coordinates setup
    {
      context: { farm: { id: 'f-gps', name: 'Fazenda Sem GPS', latitude: null, longitude: null }, documents: [], entries: [{ id: '1' }] },
      expectedCategory: 'setup',
      expectedScore: 55,
    },
    // 11. Pristine default maintenance action
    {
      context: {
        farm: { ...baseFarm, latitude: -10, longitude: -48 },
        financeSummary: { totalRevenue: 50000, totalExpenses: 20000, netResult: 30000 },
        herdMetrics: { totalActive: 100, stockingRateUA: 1.2 },
        weather: { current: { temperatureC: 22, windSpeedKmH: 10, deltaT: 5.0, thermalComfortIndex: 68 }, spraying: { canSprayNow: false } },
        documents: [{ id: '1', document_type: 'CAR', expires_on: '2027-01-01' }],
        entries: [{ id: '1' }],
      },
      expectedCategory: 'agronomy',
      expectedScore: 40,
    },
  ];

  scenarios.forEach((sc, idx) => {
    const actions = computeNextBestActions(sc.context, sc.now || new Date());
    check(actions.length > 0, `Scenario #${idx + 1} must yield candidate actions`);
    const action = actions[0];

    check(action.what && action.what.length >= 10, `Scenario #${idx + 1} action.what must be descriptive (> 10 chars)`);
    check(action.why && action.why.length >= 10, `Scenario #${idx + 1} action.why must be descriptive (> 10 chars)`);
    check(action.impact && action.impact.length >= 10, `Scenario #${idx + 1} action.impact must be descriptive (> 10 chars)`);
    check(action.action && action.action.length >= 10, `Scenario #${idx + 1} action.action must be descriptive (> 10 chars)`);
    check(action.actionUrl && action.actionUrl.startsWith('/dashboard/'), `Scenario #${idx + 1} actionUrl must be valid route`);
    check(action.actionLabel && action.actionLabel.length > 0, `Scenario #${idx + 1} actionLabel must exist`);
    checkEqual(action.priorityScore, sc.expectedScore, `Scenario #${idx + 1} score mismatch`);
    checkEqual(action.category, sc.expectedCategory, `Scenario #${idx + 1} category mismatch`);
  });
});

test('NBA-02: Simultaneous action candidates strictly sorted by priorityScore descending', () => {
  const context = {
    farm: { ...baseFarm, latitude: null, longitude: null }, // GPS setup -> 55
    financeSummary: { totalRevenue: 10000, totalExpenses: 60000, netResult: -50000 }, // Fin audit -> 72
    herdMetrics: { totalActive: 200, stockingRateUA: 2.6 }, // Grazing rot -> 80
    weather: null,
    documents: [
      { id: '1', document_type: 'CAR', expires_on: '2026-08-01' }, // Expired doc -> 98
    ],
    entries: [{ id: '1' }],
  };

  const actions = computeNextBestActions(context, new Date('2026-09-01T12:00:00Z'));
  checkEqual(actions.length, 4);

  for (let i = 0; i < actions.length - 1; i++) {
    check(
      actions[i].priorityScore >= actions[i + 1].priorityScore,
      `Action #${i} (score ${actions[i].priorityScore}) must be >= Action #${i + 1} (score ${actions[i + 1].priorityScore})`
    );
  }

  checkEqual(actions[0].id, 'nba-doc-exp-1');
  checkEqual(actions[0].priorityScore, 98);
  checkEqual(actions[1].id, 'nba-grazing-rot-farm-adversarial-1');
  checkEqual(actions[1].priorityScore, 80);
  checkEqual(actions[2].id, 'nba-fin-audit-farm-adversarial-1');
  checkEqual(actions[2].priorityScore, 72);
  checkEqual(actions[3].id, 'nba-gps-setup-farm-adversarial-1');
  checkEqual(actions[3].priorityScore, 55);
});

test('NBA-03: UI item mapper computeNextBestActionItems fidelity', () => {
  const context = {
    farm: baseFarm,
    documents: [{ id: '1', document_type: 'CAR', expires_on: '2026-08-01' }],
    entries: [{ id: '1' }],
  };

  const items = computeNextBestActionItems(context, new Date('2026-09-01T12:00:00Z'));
  checkEqual(items.length, 1);
  const item = items[0];

  checkEqual(item.score, 98);
  checkEqual(item.impactLevel, 'ALTO');
  checkEqual(item.impactClass, 'impact-high');
  checkEqual(item.ctaLabel, 'Regularizar Documento');
  checkEqual(item.actionUrl, '/dashboard/documentos');
  check(item.what.length > 10);
  check(item.why.length > 10);
  check(item.impact.length > 10);
});

// ----------------------------------------------------------------------------
// TEST HARNESS SUMMARY
// ----------------------------------------------------------------------------
console.log('\n================================================================');
console.log(`🏆 ALL CHALLENGER TESTS PASSED!`);
console.log(`📊 Test Suites: 4 | Tests Executed: ${totalTests} | Total Assertions: ${totalAssertions}`);
console.log('================================================================\n');
