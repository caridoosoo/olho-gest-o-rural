/**
 * OLHO Gestão Rural — Agricultural Intelligence: Next Best Action Engine
 * Scope: Prescriptive prioritized management recommendations structured as WHAT, WHY, IMPACT, and ACTION.
 * Formula: Prioritizes operational decisions through multi-domain urgency and economic impact weighting.
 */

import { formatarMoeda, formatarData } from '@/lib/utils/formatters';
import type {
  FarmIntelligenceContext,
  FarmContextData,
  NextBestAction,
  NextBestActionItem,
} from '@/types/copilot.types';

/**
 * Computes prioritized candidate management actions from real farm telemetry.
 */
export function computeNextBestActions(
  context: FarmIntelligenceContext | FarmContextData,
  now: Date = new Date()
): NextBestAction[] {
  const candidateActions: NextBestAction[] = [];
  const { farm, financeSummary, herdMetrics } = context;
  const weather = 'weather' in context && context.weather ? context.weather : 
    ('weatherMetrics' in context && context.weatherMetrics ? context.weatherMetrics : null);
  const documents = 'documents' in context ? context.documents : context.expiringDocuments;
  const entries = 'entries' in context ? context.entries : [];

  const nowMs = now.getTime();

  // -------------------------------------------------------------
  // 1. COMPLIANCE & LEGAL ACTIONS
  // -------------------------------------------------------------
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
      title: `Regularizar ${topDoc.document_type} vencido`,
      what: `Renovar e protocolar a atualização do documento ${topDoc.document_type} da fazenda ${farm.name}.`,
      why: `O prazo de validade expirou em ${formatarData(topDoc.expires_on)}, gerando inconformidade legal ativa.`,
      impact: 'Elimina risco de embargo de operações, desbloqueia emissão de GTA e restabelece limite de crédito rural.',
      action: 'Acesse o módulo de documentos, anexe o comprovante atualizado e registre a nova data de validade.',
      actionLabel: 'Regularizar documento',
      actionUrl: '/dashboard/documentos',
      estimatedTimeMinutes: 15,
    });
  } else if (expiring15dDocs.length > 0) {
    const topDoc = expiring15dDocs[0];
    const diffDays = Math.ceil((new Date(topDoc.expires_on!).getTime() - nowMs) / (1000 * 60 * 60 * 24));
    candidateActions.push({
      id: `nba-doc-soon-${topDoc.id}`,
      category: 'compliance',
      priorityScore: 88,
      urgency: 'alta',
      impactLevel: 'ALTO',
      title: `Protocolar renovação de ${topDoc.document_type}`,
      what: `Iniciar os trâmites de renovação da certidão/licença ${topDoc.document_type}.`,
      why: `Restam apenas ${diffDays} dias para o vencimento (${formatarData(topDoc.expires_on)}).`,
      impact: 'Evita a descontinuidade operacional e garante a manutenção de cadastros bancários e sanitários.',
      action: 'Consulte os requisitos do órgão ambiental/fiscal e envie a solicitação de renovação.',
      actionLabel: 'Acessar central de documentos',
      actionUrl: '/dashboard/documentos',
      estimatedTimeMinutes: 20,
    });
  }

  // -------------------------------------------------------------
  // 2. AGRONOMY & SPRAYING ACTIONS
  // -------------------------------------------------------------
  if (weather) {
    const { current, spraying } = weather;

    if (spraying.canSprayNow) {
      candidateActions.push({
        id: `nba-spray-opt-${farm.id}`,
        category: 'agronomy',
        priorityScore: 85,
        urgency: 'alta',
        impactLevel: 'ALTO',
        title: 'Aproveitar janela ótima de pulverização',
        what: 'Realizar aplicação de defensivos, herbicidas ou adubos foliares nos piquetes planejados.',
        why: `Condições meteorológicas ideais detectadas: Temperatura de ${current.temperatureC}°C, Vento de ${current.windSpeedKmH} km/h e Delta T em ${current.deltaT}°C.`,
        impact: 'Máxima absorção do princípio ativo pelas folhas, com taxa de evaporação e deriva inferiores a 3%.',
        action: 'Abra a telemetria climática para conferir a janela horária e mobilize a equipe de pulverização.',
        actionLabel: 'Ver telemetria de clima',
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
        title: 'Pausar operações de pulverização foliar',
        what: 'Interromper imediatamente aplicações de defensivos agrícolas até que as condições se estabilizem.',
        why: `Vento de ${current.windSpeedKmH} km/h ou Delta T elevado (${current.deltaT}°C) causam deriva severa e evaporação acelerada de gotas finas.`,
        impact: 'Economia direta de insumos (evita desperdício de até 40% da calda) e preserva áreas vizinhas e APPs.',
        action: 'Consulte a curva horária de vento no módulo de clima para identificar o próximo horário seguro.',
        actionLabel: 'Ver horários favoráveis',
        actionUrl: '/dashboard/clima',
        estimatedTimeMinutes: 10,
      });
    }

    // Bioclimatics THI mitigation
    if (current.thermalComfortIndex >= 79) {
      candidateActions.push({
        id: `nba-thi-mitigate-${farm.id}`,
        category: 'herd',
        priorityScore: 79,
        urgency: 'media',
        impactLevel: 'MÉDIO',
        title: 'Mitigar estresse térmico no rebanho bovino',
        what: 'Verificar bebedouros e disponibilizar sombra nos piquetes com animais em engorda.',
        why: `Índice de Conforto Térmico Bovino (THI) atingiu ${current.thermalComfortIndex}, indicando estresse calórico moderado a severo.`,
        impact: 'Preserva a ingestão de matéria seca diária e evita perdas no ganho médio de peso diário (GMD).',
        action: 'Confira a vazão dos bebedouros e avalie a movimentação dos lotes para áreas sombreadas.',
        actionLabel: 'Ver alertas de clima',
        actionUrl: '/dashboard/clima',
        estimatedTimeMinutes: 30,
      });
    }
  }

  // -------------------------------------------------------------
  // 3. HERD & GRAZING ACTIONS
  // -------------------------------------------------------------
  const stocking = herdMetrics?.stockingRateUA || 0;
  const totalAnimals = herdMetrics?.totalActive || 0;

  if (stocking > 2.0) {
    candidateActions.push({
      id: `nba-grazing-rot-${farm.id}`,
      category: 'herd',
      priorityScore: 80,
      urgency: 'alta',
      impactLevel: 'ALTO',
      title: 'Executar rodízio de piquetes por sobrecarga',
      what: 'Transferir lotes de gado para piquetes em descanso forrageiro.',
      why: `Taxa de lotação atual de ${stocking} UA/ha supera a capacidade de suporte ideal em pastejo contínuo.`,
      impact: 'Protege a rebrota do capim, previne a degradação de solo e assegura forragem de alta digestibilidade.',
      action: 'Consulte o Mapa Inteligente de Piquetes para planejar a rotação para o próximo talhão.',
      actionLabel: 'Abrir mapa de piquetes',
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
      title: 'Cadastrar lotes e animais do rebanho',
      what: 'Registrar os primeiros animais com brinco, categoria zootécnica e peso inicial.',
      why: 'O módulo de pecuária ainda não possui animais ativos vinculados a esta propriedade.',
      impact: 'Habilita o cálculo automático de UA/ha, projeção de abate e ganho médio diário (GMD).',
      action: 'Acesse o cadastro de rebanho e adicione os lotes da fazenda.',
      actionLabel: 'Cadastrar animais',
      actionUrl: '/dashboard/rebanho',
      estimatedTimeMinutes: 20,
    });
  }

  // -------------------------------------------------------------
  // 4. FINANCIAL & FISCAL ACTIONS
  // -------------------------------------------------------------
  const rev = financeSummary?.totalRevenue || 0;
  const exp = financeSummary?.totalExpenses || 0;
  const net = financeSummary?.netResult ?? (rev - exp);

  if (net < 0 && exp > 0) {
    const topCat = financeSummary?.topCategories[0]?.category_name || 'insumos';
    candidateActions.push({
      id: `nba-fin-audit-${farm.id}`,
      category: 'finance',
      priorityScore: 72,
      urgency: 'media',
      impactLevel: 'ALTO',
      title: 'Auditar despesas operacionais em déficit',
      what: `Revisar os lançamentos da categoria ${topCat} e renegociar prazos de pagamento.`,
      why: `Déficit operacional acumulado de ${formatarMoeda(Math.abs(net))} no período analisado.`,
      impact: 'Estabiliza a liquidez do fluxo de caixa e evita captação de crédito emergencial a juros elevados.',
      action: 'Analise o extrato detalhado por categorias e ajuste o fluxo de compras.',
      actionLabel: 'Ver painel financeiro',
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
      title: 'Importar notas fiscais eletrônicas (NF-e)',
      what: 'Fazer o upload de arquivos XML emitidos pela SEFAZ.',
      why: 'Nenhuma nota fiscal foi lançada no período, impossibilitando apuração de custos fiscais.',
      impact: 'Classificação automática em 27 contas rurais e apuração exata do custo por arroba (@).',
      action: 'Arraste os arquivos XML para o formulário de importação rápida.',
      actionLabel: 'Lançar nota fiscal',
      actionUrl: '/dashboard/lancar-nf',
      estimatedTimeMinutes: 15,
    });
  }

  // -------------------------------------------------------------
  // 5. GPS / PROPERTY METADATA ACTIONS
  // -------------------------------------------------------------
  if (!farm.latitude || !farm.longitude) {
    candidateActions.push({
      id: `nba-gps-setup-${farm.id}`,
      category: 'setup',
      priorityScore: 55,
      urgency: 'baixa',
      impactLevel: 'MÉDIO',
      title: 'Configurar coordenadas geográficas da fazenda',
      what: 'Cadastrar latitude e longitude oficiais da sede da propriedade.',
      why: 'A telemetria de agrometeorologia hiperlocal depende da localização precisa da fazenda.',
      impact: 'Desbloqueia previsões climáticas com algoritmo Delta T da Embrapa e alertas de chuva.',
      action: 'Acesse a tela de localização e insira as coordenadas GPS da sede.',
      actionLabel: 'Configurar localização',
      actionUrl: '/dashboard/localizacao',
      estimatedTimeMinutes: 10,
    });
  }

  // Default maintenance action if farm is in 100% optimal state
  if (candidateActions.length === 0) {
    candidateActions.push({
      id: `nba-default-opt-${farm.id}`,
      category: 'agronomy',
      priorityScore: 40,
      urgency: 'baixa',
      impactLevel: 'BAIXO',
      title: 'Revisar relatórios e balanço mensal',
      what: 'Gerar relatório consolidado de receitas e despesas e conferir movimentações.',
      why: 'Todas as operações, conformidades e janelas climáticas estão sob controle e sem pendências.',
      impact: 'Mantém o banco de dados da propriedade perfeitamente sincronizado para decisões futuras.',
      action: 'Exporte o relatório financeiro seguro para arquivamento ou contabilidade.',
      actionLabel: 'Gerar relatório',
      actionUrl: '/dashboard/relatorios',
      estimatedTimeMinutes: 15,
    });
  }

  // Sort candidate actions by priorityScore descending
  return candidateActions.sort((a, b) => b.priorityScore - a.priorityScore);
}

/**
 * Helper to convert NextBestAction items to NextBestActionItem format for dashboard widgets.
 */
export function computeNextBestActionItems(
  context: FarmIntelligenceContext | FarmContextData,
  now: Date = new Date()
): NextBestActionItem[] {
  const actions = computeNextBestActions(context, now);

  return actions.map((a) => {
    let impactClass: 'impact-high' | 'impact-med' | 'impact-low' = 'impact-med';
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
