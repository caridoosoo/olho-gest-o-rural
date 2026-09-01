/**
 * OLHO Gestão Rural — Agricultural Intelligence: Attention Center Engine
 * Scope: Active deterministic multi-domain risk detector scanning compliance, financial, herd, and agrometeorology.
 * Output: Prioritized operational alerts with severity ranking, impact descriptions, and resolution deep-links.
 */

import { formatarMoeda, formatarData } from '@/lib/utils/formatters';
import type {
  FarmIntelligenceContext,
  FarmContextData,
  AttentionItem,
  AttentionAlert,
  AttentionSeverity,
} from '@/types/copilot.types';

/**
 * Scans farm telemetry and detects all active risk conditions sorted by urgency score.
 */
export function detectAttentionAlerts(
  context: FarmIntelligenceContext | FarmContextData,
  now: Date = new Date()
): AttentionItem[] {
  const alerts: AttentionItem[] = [];
  const { farm, financeSummary, herdMetrics } = context;
  const weather = 'weather' in context && context.weather ? context.weather : 
    ('weatherMetrics' in context && context.weatherMetrics ? context.weatherMetrics : null);
  const documents = 'documents' in context ? context.documents : context.expiringDocuments;
  const entries = 'entries' in context ? context.entries : [];

  const nowMs = now.getTime();

  // -------------------------------------------------------------
  // 1. COMPLIANCE & STATUTORY DOCUMENT RULES
  // -------------------------------------------------------------
  documents.forEach((doc) => {
    if (!doc.expires_on) return;
    const expiresMs = new Date(doc.expires_on).getTime();
    const diffDays = Math.ceil((expiresMs - nowMs) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      // AC-DOC-01: Documento Vencido (CRITICAL)
      alerts.push({
        id: `ac-doc-exp-${doc.id}`,
        category: 'compliance',
        severity: 'critical',
        urgencyScore: 100,
        title: `Documento vencido: ${doc.document_type}`,
        description: `O documento ${doc.document_type} (${doc.document_number || 'S/N'}) venceu em ${formatarData(doc.expires_on)}.`,
        impact: 'Bloqueio imediato de crédito rural (Pronaf/Pronamp), impedimento na emissão de GTA e risco de embargo fiscal.',
        recommendedAction: 'Regularize o documento ou solicite renovação junto ao órgão competente.',
        actionUrl: '/dashboard/documentos',
        actionLabel: 'Renovar documento',
        detectedAt: now.toISOString(),
        metadata: { docId: doc.id, documentType: doc.document_type, diffDays },
      });
    } else if (diffDays <= 15) {
      // AC-DOC-02: Vencimento Iminente <= 15d (CRITICAL)
      alerts.push({
        id: `ac-doc-soon15-${doc.id}`,
        category: 'compliance',
        severity: 'critical',
        urgencyScore: 85,
        title: `Vencimento iminente: ${doc.document_type}`,
        description: `O documento ${doc.document_type} expira em ${diffDays} dia(s) (${formatarData(doc.expires_on)}).`,
        impact: 'Risco iminente de descontinuidade operacional e bloqueio de certidões negativas.',
        recommendedAction: 'Protocolar pedido de renovação com urgência.',
        actionUrl: '/dashboard/documentos',
        actionLabel: 'Acessar documento',
        detectedAt: now.toISOString(),
        metadata: { docId: doc.id, documentType: doc.document_type, diffDays },
      });
    } else if (diffDays <= 30) {
      // AC-DOC-03: Vencimento Próximo 16-30d (WARNING)
      alerts.push({
        id: `ac-doc-soon30-${doc.id}`,
        category: 'compliance',
        severity: 'warning',
        urgencyScore: 60,
        title: `Vencimento em 30 dias: ${doc.document_type}`,
        description: `O documento ${doc.document_type} vence em ${diffDays} dias (${formatarData(doc.expires_on)}).`,
        impact: 'Necessidade de agendamento de protocolo para evitar perda do prazo legal.',
        recommendedAction: 'Reunir documentação necessária para entrada no protocolo.',
        actionUrl: '/dashboard/documentos',
        actionLabel: 'Ver prazos',
        detectedAt: now.toISOString(),
        metadata: { docId: doc.id, documentType: doc.document_type, diffDays },
      });
    }
  });

  // -------------------------------------------------------------
  // 2. FINANCIAL & CASHFLOW RULES
  // -------------------------------------------------------------
  const rev = financeSummary?.totalRevenue || 0;
  const exp = financeSummary?.totalExpenses || 0;
  const net = financeSummary?.netResult ?? (rev - exp);

  if (net < -50000) {
    // AC-FIN-01: Déficit Operacional Severo
    alerts.push({
      id: `ac-fin-def-crit-${farm.id}`,
      category: 'financial',
      severity: 'critical',
      urgencyScore: 80,
      title: 'Déficit operacional severo',
      description: `As despesas superam as receitas em ${formatarMoeda(Math.abs(net))} no período consolidado.`,
      impact: 'Descompasso severo de fluxo de caixa exigindo aporte de capital de giro ou reprogramação de passivos.',
      recommendedAction: 'Auditar centros de custo, postergar investimentos não essenciais e antecipar faturamento.',
      actionUrl: '/dashboard/financeiro',
      actionLabel: 'Auditar finanças',
      detectedAt: now.toISOString(),
      metadata: { net, rev, exp },
    });
  } else if (net < 0 && exp > 0) {
    // AC-FIN-02: Despesas Superam Receitas
    alerts.push({
      id: `ac-fin-def-warn-${farm.id}`,
      category: 'financial',
      severity: 'warning',
      urgencyScore: 55,
      title: 'Resultado operacional negativo',
      description: `Saldo líquido do período em ${formatarMoeda(net)} (Despesas: ${formatarMoeda(exp)} vs Receitas: ${formatarMoeda(rev)}).`,
      impact: 'Consumo de reservas e margem líquida comprimida na safra.',
      recommendedAction: 'Acompanhar relatório de centros de custo e fluxo projetado.',
      actionUrl: '/dashboard/financeiro',
      actionLabel: 'Ver fluxo de caixa',
      detectedAt: now.toISOString(),
      metadata: { net, rev, exp },
    });
  } else if (rev === 0 && exp === 0 && entries.length === 0) {
    // AC-FIN-03: Sem Lançamentos Financeiros
    alerts.push({
      id: `ac-fin-empty-${farm.id}`,
      category: 'setup',
      severity: 'info',
      urgencyScore: 35,
      title: 'Nenhum lançamento financeiro',
      description: 'A fazenda ainda não possui notas fiscais ou despesas registradas.',
      impact: 'Impossibilidade de apurar custo da arroba produzida (@) e balanço fiscal.',
      recommendedAction: 'Importe notas fiscais XML da SEFAZ para iniciar a gestão financeira.',
      actionUrl: '/dashboard/lancar-nf',
      actionLabel: 'Lançar nota fiscal',
      detectedAt: now.toISOString(),
    });
  }

  // -------------------------------------------------------------
  // 3. HERD, ZOOTECHNICS & GRAZING RULES
  // -------------------------------------------------------------
  const stocking = herdMetrics?.stockingRateUA || 0;
  const activeHeads = herdMetrics?.totalActive || 0;

  if (stocking > 2.5) {
    // AC-HRD-01: Sobrecarga de Pastagem Severa
    alerts.push({
      id: `ac-hrd-overload-crit-${farm.id}`,
      category: 'herd',
      severity: 'critical',
      urgencyScore: 90,
      title: 'Sobrecarga severa de pastagem',
      description: `Taxa de lotação em ${stocking} UA/ha (acima do limite seguro de 2.0 UA/ha).`,
      impact: 'Rapamento forrageiro acelerado, compactação de solo, degradação da pastagem e perda de peso no gado.',
      recommendedAction: 'Mover lotes para piquetes de alívio ou implementar suplementação no cocho.',
      actionUrl: '/dashboard/smart-map',
      actionLabel: 'Manejar piquetes',
      detectedAt: now.toISOString(),
      metadata: { stockingRateUA: stocking },
    });
  } else if (stocking > 1.8) {
    // AC-HRD-02: Lotação Acima da Média
    alerts.push({
      id: `ac-hrd-overload-warn-${farm.id}`,
      category: 'herd',
      severity: 'warning',
      urgencyScore: 70,
      title: 'Taxa de lotação elevada',
      description: `Taxa de lotação em ${stocking} UA/ha próxima da capacidade máxima de suporte.`,
      impact: 'Redução do tempo de descanso dos piquetes em sistema rotacionado.',
      recommendedAction: 'Monitorar altura de entrada e saída do capim nos talhões.',
      actionUrl: '/dashboard/smart-map',
      actionLabel: 'Ver mapa de piquetes',
      detectedAt: now.toISOString(),
      metadata: { stockingRateUA: stocking },
    });
  } else if (activeHeads === 0) {
    // AC-HRD-03: Sem Animais Cadastrados
    alerts.push({
      id: `ac-hrd-empty-${farm.id}`,
      category: 'setup',
      severity: 'info',
      urgencyScore: 30,
      title: 'Rebanho não cadastrado',
      description: 'Nenhum animal ou lote bovino cadastrado na propriedade.',
      impact: 'Métricas zootécnicas, GMD e taxa de lotação desabilitados.',
      recommendedAction: 'Cadastre os primeiros animais ou lotes para ativar o controle de rebanho.',
      actionUrl: '/dashboard/rebanho',
      actionLabel: 'Cadastrar animais',
      detectedAt: now.toISOString(),
    });
  }

  // -------------------------------------------------------------
  // 4. WEATHER & AGROMETEOROLOGY RULES
  // -------------------------------------------------------------
  if (weather) {
    const { current, spraying } = weather;

    // AC-WTH-01: Vento / Deriva Proibitiva
    if (current.windSpeedKmH > 15 || current.deltaT > 10 || current.deltaT < 2) {
      alerts.push({
        id: `ac-wth-spray-crit-${farm.id}`,
        category: 'weather',
        severity: 'critical',
        urgencyScore: 75,
        title: 'Condição meteorológica proibitiva para pulverização',
        description: `Vento de ${current.windSpeedKmH} km/h e Delta T em ${current.deltaT}°C inviabilizam aplicação foliar segura.`,
        impact: 'Perda de defensivos por evaporação/deriva, contaminação de áreas vizinhas e baixa eficiência biológica.',
        recommendedAction: 'Suspender aplicações de pulverizador até a normalização dos ventos e umidade.',
        actionUrl: '/dashboard/clima',
        actionLabel: 'Ver telemetria climática',
        detectedAt: now.toISOString(),
        metadata: { windSpeedKmH: current.windSpeedKmH, deltaT: current.deltaT },
      });
    }

    // AC-WTH-02: Estresse Térmico Bovino Severo
    if (current.thermalComfortIndex >= 84) {
      alerts.push({
        id: `ac-wth-thi-crit-${farm.id}`,
        category: 'weather',
        severity: 'critical',
        urgencyScore: 80,
        title: 'Alerta de estresse térmico no rebanho (THI elevado)',
        description: `Índice de Conforto Térmico Bovino (THI) em ${current.thermalComfortIndex} (Emergência Térmica).`,
        impact: 'Queda drástica no consumo de matéria seca, prostração, redução de ganho de peso e estresse metabólico.',
        recommendedAction: 'Garantir acesso irrestrito a água limpa fresca e áreas sombreadas nos piquetes.',
        actionUrl: '/dashboard/clima',
        actionLabel: 'Consultar índice térmico',
        detectedAt: now.toISOString(),
        metadata: { thi: current.thermalComfortIndex },
      });
    }
  } else {
    // AC-WTH-04: Sem Coordenadas GPS
    alerts.push({
      id: `ac-wth-nogps-${farm.id}`,
      category: 'setup',
      severity: 'info',
      urgencyScore: 40,
      title: 'Coordenadas da propriedade pendentes',
      description: 'Latitude e longitude não cadastradas na sede da fazenda.',
      impact: 'Impossibilidade de gerar previsões agrometeorológicas hiperlocais e telemetria de pulverização.',
      recommendedAction: 'Cadastre a localização geográfica para desbloquear o módulo de clima.',
      actionUrl: '/dashboard/localizacao',
      actionLabel: 'Configurar GPS',
      detectedAt: now.toISOString(),
    });
  }

  // Sort descending by urgency score (100 -> 0)
  return alerts.sort((a, b) => b.urgencyScore - a.urgencyScore);
}

/**
 * Helper to convert AttentionItem list to simplified AttentionAlert format for UI widgets.
 */
export function detectAttentionAlertsSimplified(
  context: FarmIntelligenceContext | FarmContextData,
  now: Date = new Date()
): AttentionAlert[] {
  const fullAlerts = detectAttentionAlerts(context, now);

  return fullAlerts.map((a) => {
    let uiSeverity: 'critico' | 'aviso' | 'info' = 'info';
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
