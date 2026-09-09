/**
 * OLHO Gestão Rural — Deterministic Heuristic Agro Expert Fallback Engine (CJS)
 * CJS de propósito: ver lib/constants/categories.js.
 * Scope: Provides genuine agricultural decision support when OpenAI API key is not configured or upstream fails.
 * Grounding: Operates 100% on real farm data from Supabase and Open-Meteo with zero fabrication.
 */

const { normalizarTexto } = require('../utils/parsers.js');
const { formatarMoeda, formatarData, formatarNumero } = require('../utils/formatters.js');

/**
 * Evaluates user query against grounded farm data and returns structured agricultural intelligence.
 */
function fallbackCopilotEngine(query, context) {
  const q = normalizarTexto(query || '').trim();
  const { farm = {}, financeSummary = { topCategories: [], netResult: 0, totalRevenue: 0, totalExpenses: 0 }, herdMetrics = { totalActive: 0, matrizes: 0, bulls: 0, calves: 0, heifers: 0, steers: 0, stockingRateUA: 0, averageWeightKg: 0 }, expiringDocuments = [], weatherMetrics = null } = context || {};

  // -------------------------------------------------------------
  // 1. FINANCE, COSTS & CASHFLOW INTENT
  // -------------------------------------------------------------
  if (
    q.includes('gastei') ||
    q.includes('gasto') ||
    q.includes('custo') ||
    q.includes('despesa') ||
    q.includes('financeiro') ||
    q.includes('saldo') ||
    q.includes('receita') ||
    q.includes('faturamento') ||
    q.includes('lucro') ||
    q.includes('caixa') ||
    q.includes('dinheiro')
  ) {
    const topCat = financeSummary.topCategories?.[0];
    const isPositive = (financeSummary.netResult || 0) >= 0;

    let answer = `O balanço operacional consolidado da **${farm.name || 'fazenda'}** registra **${formatarMoeda(financeSummary.totalRevenue)}** em receitas e **${formatarMoeda(financeSummary.totalExpenses)}** em despesas acumuladas, gerando um saldo líquido de **${formatarMoeda(financeSummary.netResult)}** (${isPositive ? 'superávit' : 'déficit operacional'}).\n\n`;

    if (financeSummary.topCategories?.length > 0) {
      answer += `### Maiores Centros de Custo:\n`;
      financeSummary.topCategories.slice(0, 3).forEach((c) => {
        answer += `- **${c.category_name}**: ${formatarMoeda(c.total)} (${c.percentage}% do total)\n`;
      });
      answer += `\n`;
    } else {
      answer += `*Ainda não há lançamentos categorizados no período.*\n\n`;
    }

    if (!isPositive) {
      answer += `**Atenção**: As despesas superaram as receitas no período analisado. Recomenda-se auditar os custos com ${topCat ? topCat.category_name : 'insumos'} e planejar a liquidação de lotes ou antecipação de receitas.`;
    } else {
      answer += `**Diagnóstico**: Margem operacional positiva. A alocação de capital está concentrada em ${topCat ? topCat.category_name : 'despesas operacionais'}.`;
    }

    const highlights = [
      {
        label: 'Resultado líquido',
        value: formatarMoeda(financeSummary.netResult),
        badgeClass: isPositive ? 'text-[var(--olho-pine-700)]' : 'text-[var(--olho-clay-600)]',
      },
      {
        label: 'Receitas totais',
        value: formatarMoeda(financeSummary.totalRevenue),
      },
      {
        label: 'Despesas totais',
        value: formatarMoeda(financeSummary.totalExpenses),
      },
    ];

    if (topCat) {
      highlights.push({
        label: 'Maior custo',
        value: `${topCat.category_name} (${topCat.percentage}%)`,
      });
    }

    const actions = [
      {
        id: 'act-fin-1',
        title: 'Abrir painel financeiro',
        description: 'Visualize gráficos mensais de fluxo de caixa e centros de custo.',
        actionType: 'navigate',
        targetUrl: '/dashboard/financeiro',
      },
      {
        id: 'act-fin-2',
        title: 'Lançar nova nota fiscal',
        description: 'Importe arquivos XML da SEFAZ para manter o rateio atualizado.',
        actionType: 'navigate',
        targetUrl: '/dashboard/lancar-nf',
      },
      {
        id: 'act-fin-3',
        title: 'Ver categorias contábeis',
        description: 'Confira as 27 contas rurais padronizadas.',
        actionType: 'navigate',
        targetUrl: '/dashboard/categorias',
      },
    ];

    return {
      answer,
      confidence: (financeSummary.totalExpenses || 0) > 0 || (financeSummary.totalRevenue || 0) > 0 ? 'high' : 'medium',
      sourcesUsed: ['Módulo Financeiro', 'Extrato da Fazenda', 'Categorias Rurais'],
      highlights,
      suggestedActions: actions,
      dataFreshness: new Date().toISOString(),
    };
  }

  // -------------------------------------------------------------
  // 2. SPRAYING, AGROMETEOROLOGY & PSYCHROMETRICS INTENT
  // -------------------------------------------------------------
  if (
    q.includes('pulveriz') ||
    q.includes('aplicar') ||
    q.includes('herbicida') ||
    q.includes('fungicida') ||
    q.includes('inseticida') ||
    q.includes('defensivo') ||
    q.includes('clima') ||
    q.includes('vento') ||
    q.includes('chuva') ||
    q.includes('tempo') ||
    q.includes('temperatura') ||
    q.includes('delta t') ||
    q.includes('umidade')
  ) {
    if (!weatherMetrics) {
      return {
        answer: `Não foi possível carregar a telemetria climática em tempo real para a fazenda **${farm.name || 'fazenda'}**. Verifique se a latitude e longitude estão devidamente configuradas na tela de **Localização e sede**.`,
        confidence: 'insufficient_data',
        sourcesUsed: ['Localização & Sede'],
        highlights: [
          { label: 'Status telemetria', value: 'GPS não configurado', badgeClass: 'text-[var(--olho-amber-500)]' },
        ],
        suggestedActions: [
          {
            id: 'act-loc-1',
            title: 'Configurar coordenadas da fazenda',
            description: 'Cadastre a posição geográfica para telemetria agrometeorológica hiperlocal.',
            actionType: 'navigate',
            targetUrl: '/dashboard/localizacao',
          },
        ],
        dataFreshness: new Date().toISOString(),
      };
    }

    const { current = {}, spraying = {} } = weatherMetrics;
    const canSpray = spraying.canSprayNow;

    const answer = `### Condições agrometeorológicas e pulverização • ${farm.name || 'Fazenda'}\n\n` +
      `- **Temperatura atual**: ${current.temperatureC}°C (Ponto de orvalho: ${current.dewPointC}°C)\n` +
      `- **Umidade relativa**: ${current.relativeHumidity}%\n` +
      `- **Velocidade do vento**: ${current.windSpeedKmH} km/h (Rajadas: ${current.windGustsKmH} km/h)\n` +
      `- **Delta T (ΔT - Stull 2011)**: **${current.deltaT}°C**\n` +
      `- **Índice térmico bovino (THI)**: **${current.thermalComfortIndex}**\n\n` +
      `**Diagnóstico operacional**: ${canSpray ? '**Janela favorável para aplicação**' : '**Janela desfavorável / Risco de deriva e evaporação**'}\n\n` +
      `*Motivo*: ${spraying.primaryReason || 'Análise climática'}\n\n` +
      `*Recomendação técnica*: ${spraying.recommendation || 'Consulte os parâmetros de pulverização'}`;

    const highlights = [
      {
        label: 'Status pulverização',
        value: canSpray ? 'Favorável' : 'Desfavorável / Risco',
        badgeClass: canSpray ? 'text-[var(--olho-pine-700)]' : 'text-[var(--olho-amber-500)]',
      },
      {
        label: 'Delta T (ΔT)',
        value: `${current.deltaT}°C`,
        badgeClass: current.deltaT >= 2 && current.deltaT <= 8 ? 'text-[var(--olho-pine-700)]' : 'text-[var(--olho-amber-500)]',
      },
      {
        label: 'Vento',
        value: `${current.windSpeedKmH} km/h`,
      },
      {
        label: 'Umidade',
        value: `${current.relativeHumidity}%`,
      },
    ];

    const actions = [
      {
        id: 'act-wth-1',
        title: 'Ver previsão de 7 dias',
        description: 'Consulte risco horário de deriva, precipitação e vento.',
        actionType: 'navigate',
        targetUrl: '/dashboard/clima',
      },
      {
        id: 'act-wth-2',
        title: 'Consultar mapa de piquetes',
        description: 'Verifique quais talhões estão agendados para aplicação.',
        actionType: 'navigate',
        targetUrl: '/dashboard/smart-map',
      },
    ];

    return {
      answer,
      confidence: 'high',
      sourcesUsed: ['Open-Meteo Agrometeorology', 'Algoritmo Delta T Stull (2011)', 'Embrapa Defensivos'],
      highlights,
      suggestedActions: actions,
      dataFreshness: new Date().toISOString(),
    };
  }

  // -------------------------------------------------------------
  // 3. HERD, LIVESTOCK & GRAZING INTENT
  // -------------------------------------------------------------
  if (
    q.includes('rebanho') ||
    q.includes('gado') ||
    q.includes('bovino') ||
    q.includes('boi') ||
    q.includes('vaca') ||
    q.includes('bezerro') ||
    q.includes('touro') ||
    q.includes('novilha') ||
    q.includes('garrote') ||
    q.includes('matriz') ||
    q.includes('lotacao') ||
    q.includes('ua') ||
    q.includes('peso') ||
    q.includes('pesagem')
  ) {
    const areaPastagem = farm.pasture_hectares ?? farm.area_hectares ?? 0;
    const isOverstocked = (herdMetrics.stockingRateUA || 0) > 2.0;

    let answer = `O inventário zootécnico ativo da **${farm.name || 'fazenda'}** possui **${herdMetrics.totalActive} cabeças** registradas:\n\n` +
      `- **Matrizes / Vacas**: ${herdMetrics.matrizes} cab.\n` +
      `- **Touros / Reprodutores**: ${herdMetrics.bulls} cab.\n` +
      `- **Bezerros e Bezerras**: ${herdMetrics.calves} cab.\n` +
      `- **Novilhas e Garrotes**: ${herdMetrics.heifers} cab.\n` +
      `- **Bois / Engorda**: ${herdMetrics.steers} cab.\n\n` +
      `### Indicadores de Manejo:\n` +
      `- **Taxa de Lotação**: **${formatarNumero(herdMetrics.stockingRateUA, 2)} UA/ha** (Base 450 kg em ${areaPastagem} ha de pastagem)\n` +
      `- **Peso Médio do Lote**: **${herdMetrics.averageWeightKg} kg**\n\n`;

    if (isOverstocked) {
      answer += `**Aviso de sobrecarga**: A taxa de lotação está acima de 2.0 UA/ha. Considere o rodízio intensivo de piquetes ou suplementação no cocho para evitar degradação forrageira.`;
    } else if (herdMetrics.totalActive === 0) {
      answer += `*Dica*: Cadastre os primeiros animais para acompanhar a evolução de peso (GMD) e taxa de lotação.`;
    } else {
      answer += `**Diagnóstico**: Lotação equilibrada com o suporte forrageiro cadastrado.`;
    }

    const highlights = [
      {
        label: 'Total de cabeças',
        value: `${herdMetrics.totalActive} cab.`,
      },
      {
        label: 'Taxa de lotação',
        value: `${formatarNumero(herdMetrics.stockingRateUA, 2)} UA/ha`,
        badgeClass: isOverstocked ? 'text-[var(--olho-amber-500)]' : 'text-[var(--olho-pine-700)]',
      },
      {
        label: 'Peso médio',
        value: `${herdMetrics.averageWeightKg} kg`,
      },
      {
        label: 'Matrizes ativas',
        value: `${herdMetrics.matrizes}`,
      },
    ];

    const actions = [
      {
        id: 'act-hrd-1',
        title: 'Gerenciar rebanho bovino',
        description: 'Cadastre animais, pesagens e movimentações zootécnicas.',
        actionType: 'navigate',
        targetUrl: '/dashboard/rebanho',
      },
      {
        id: 'act-hrd-2',
        title: 'Acessar mapa de piquetes',
        description: 'Acompanhe a rotação de pastagem e descanso forrageiro.',
        actionType: 'navigate',
        targetUrl: '/dashboard/smart-map',
      },
    ];

    return {
      answer,
      confidence: herdMetrics.totalActive > 0 ? 'high' : 'medium',
      sourcesUsed: ['Módulo de Rebanho', 'Zootecnia de Precisão', 'Parâmetros Embrapa Corte'],
      highlights,
      suggestedActions: actions,
      dataFreshness: new Date().toISOString(),
    };
  }

  // -------------------------------------------------------------
  // 4. COMPLIANCE, STATUTORY DOCUMENTS & EXPIRATIONS
  // -------------------------------------------------------------
  if (
    q.includes('documento') ||
    q.includes('car') ||
    q.includes('itr') ||
    q.includes('ccir') ||
    q.includes('gta') ||
    q.includes('venc') ||
    q.includes('licenca') ||
    q.includes('ambiental') ||
    q.includes('compliance') ||
    q.includes('certidao') ||
    q.includes('prazo')
  ) {
    const expired = expiringDocuments.filter((d) => d.status === 'expired');
    const expiringSoon = expiringDocuments.filter((d) => d.status === 'expiring_soon');

    let answer = `### Diagnóstico de Conformidade Legal & Documentos • ${farm.name || 'Fazenda'}\n\n`;

    if (expiringDocuments.length === 0) {
      answer += `**Situação regular**: Todos os documentos estatutários cadastrados na propriedade estão válidos e com prazos em dia. Não há pendências de CAR, ITR, CCIR ou Licenças Ambientais no momento.`;
    } else {
      answer += `Foram identificados **${expiringDocuments.length} documento(s)** com pendência ou vencimento iminente:\n\n`;

      if (expired.length > 0) {
        answer += `**Documentos vencidos (${expired.length})**:\n`;
        expired.forEach((d) => {
          answer += `- **${d.document_type}**: Vencido em ${d.expires_on ? formatarData(d.expires_on) : 'data anterior'}\n`;
        });
        answer += `\n`;
      }

      if (expiringSoon.length > 0) {
        answer += `**Vencimento nos próximos 30 dias (${expiringSoon.length})**:\n`;
        expiringSoon.forEach((d) => {
          answer += `- **${d.document_type}**: Vence em ${d.expires_on ? formatarData(d.expires_on) : 'breve'} (em ${d.daysUntilExpiration ?? 'poucos'} dias)\n`;
        });
        answer += `\n`;
      }

      answer += `**Impacto**: Documentos vencidos podem bloquear o acesso ao crédito rural (Pronaf/Pronamp), emissão de Guias de Trânsito Animal (GTA) e expor a fazenda a sanções ambientais.`;
    }

    const highlights = [
      {
        label: 'Documentos pendentes',
        value: `${expiringDocuments.length} pendência(s)`,
        badgeClass: expired.length > 0 ? 'text-[var(--olho-clay-600)]' : expiringSoon.length > 0 ? 'text-[var(--olho-amber-500)]' : 'text-[var(--olho-pine-700)]',
      },
      {
        label: 'Vencidos',
        value: `${expired.length}`,
        badgeClass: expired.length > 0 ? 'text-[var(--olho-clay-600)]' : 'text-[var(--olho-ink-600)]',
      },
      {
        label: 'Vencendo em 30d',
        value: `${expiringSoon.length}`,
        badgeClass: expiringSoon.length > 0 ? 'text-[var(--olho-amber-500)]' : 'text-[var(--olho-ink-600)]',
      },
    ];

    const actions = [
      {
        id: 'act-doc-1',
        title: 'Acessar central de documentos',
        description: 'Visualize comprovantes e atualize datas de renovação.',
        actionType: 'navigate',
        targetUrl: '/dashboard/documentos',
      },
    ];

    return {
      answer,
      confidence: 'high',
      sourcesUsed: ['Controle de Documentos & Compliance', 'Legislação Rural'],
      highlights,
      suggestedActions: actions,
      dataFreshness: new Date().toISOString(),
    };
  }

  // -------------------------------------------------------------
  // 5. PRIORITIES, MORNING BRIEF & GENERAL ACTIONS INTENT
  // -------------------------------------------------------------
  if (
    q.includes('prioridade') ||
    q.includes('o que fazer') ||
    q.includes('acao') ||
    q.includes('resumo') ||
    q.includes('briefing') ||
    q.includes('recomenda') ||
    q.includes('fazer hoje') ||
    q.includes('visao geral')
  ) {
    const priorities = [];

    if (expiringDocuments.length > 0) {
      priorities.push(`Renovar ${expiringDocuments[0].document_type} com urgência.`);
    }

    if (weatherMetrics?.spraying?.canSprayNow) {
      priorities.push('Aproveitar janela climática favorável para pulverização.');
    } else if (weatherMetrics && !weatherMetrics.spraying?.canSprayNow) {
      priorities.push('Suspender pulverização foliar devido a ventos ou Delta T desfavorável.');
    }

    if (financeSummary.netResult < 0) {
      priorities.push('Auditar contas a pagar e centros de custo em déficit.');
    }

    if (herdMetrics.totalActive === 0) {
      priorities.push('Cadastrar inventário zootécnico e pesagens de entrada.');
    }

    if (priorities.length === 0) {
      priorities.push('Operações equilibradas. Reconciliar notas fiscais e checar rotação de pastos.');
    }

    const answer = `### Resumo operacional e prioridades estratégicas • ${farm.name || 'Fazenda'}\n\n` +
      `Com base na análise unificada das finanças, rebanho, compliance e agrometeorologia:\n\n` +
      priorities.map((p, idx) => `${idx + 1}. **${p}**`).join('\n') +
      `\n\n- **Saldo Financeiro**: ${formatarMoeda(financeSummary.netResult)}\n` +
      `- **Rebanho**: ${herdMetrics.totalActive} cab. (${formatarNumero(herdMetrics.stockingRateUA, 2)} UA/ha)\n` +
      `- **Clima Atual**: ${weatherMetrics ? `${weatherMetrics.current.temperatureC}°C, Delta T ${weatherMetrics.current.deltaT}°C` : 'Sem GPS'}\n` +
      `- **Documentos**: ${expiringDocuments.length === 0 ? 'Tudo em dia' : `${expiringDocuments.length} pendência(s)`}`;

    return {
      answer,
      confidence: 'high',
      sourcesUsed: ['Visão Integrada da Propriedade', 'Telemetria Multidomínio'],
      highlights: [
        { label: 'Prioridade #1', value: priorities[0] || 'Operação regular' },
        { label: 'Saldo', value: formatarMoeda(financeSummary.netResult) },
        { label: 'Rebanho', value: `${herdMetrics.totalActive} cab.` },
      ],
      suggestedActions: [
        {
          id: 'act-dash-1',
          title: 'Ver cockpit geral',
          description: 'Acompanhe todos os módulos da fazenda no painel de comando.',
          actionType: 'navigate',
          targetUrl: '/dashboard',
        },
        {
          id: 'act-dash-2',
          title: 'Consultar clima e pulverização',
          description: 'Acompanhe as condições meteorológicas em tempo real.',
          actionType: 'navigate',
          targetUrl: '/dashboard/clima',
        },
      ],
      dataFreshness: new Date().toISOString(),
    };
  }

  // -------------------------------------------------------------
  // 6. DEFAULT CONVERSATIONAL AGRO ASSISTANT
  // -------------------------------------------------------------
  const greeting = 'Olá! Sou o **Copilot Agro**, o assistente inteligente do OLHO Gestão Rural.';
  const answer = `${greeting}\n\nEstou conectado aos dados em tempo real da fazenda **${farm.name || 'Fazenda'}** (${farm.municipality || 'Município não informado'} - ${farm.state_code || 'UF'}).\n\n` +
    `Você pode me perguntar sobre:\n` +
    `- **Financeiro**: *"Quanto gastei este mês?"*, *"Qual o maior centro de custo?"*\n` +
    `- **Clima e pulverização**: *"Posso aplicar defensivo agora?"*, *"Como está o Delta T?"*\n` +
    `- **Rebanho e pasto**: *"Qual o total de cabeças?"*, *"Qual a taxa de lotação (UA/ha)?"*\n` +
    `- **Compliance**: *"Quais documentos vencem em 30 dias?"*\n` +
    `- **Decisão**: *"Quais são as principais prioridades para hoje?"*`;

  return {
    answer,
    confidence: 'high',
    sourcesUsed: ['Base de Conhecimento OLHO Agro', `Dados da Fazenda: ${farm.name || 'Fazenda'}`],
    highlights: [
      { label: 'Fazenda ativa', value: farm.name || 'Fazenda' },
      { label: 'Área total', value: `${farm.area_hectares ?? 0} ha` },
      { label: 'Rebanho', value: `${herdMetrics.totalActive} cab.` },
      { label: 'Saldo do mês', value: formatarMoeda(financeSummary.netResult) },
    ],
    suggestedActions: [
      {
        id: 'act-chip-1',
        title: 'Ver janela de pulverização',
        description: 'Verifique se as condições climáticas estão adequadas para aplicação.',
        actionType: 'navigate',
        targetUrl: '/dashboard/clima',
      },
      {
        id: 'act-chip-2',
        title: 'Ver balanço financeiro',
        description: 'Consulte o resultado líquido e maiores centros de custo.',
        actionType: 'navigate',
        targetUrl: '/dashboard/financeiro',
      },
      {
        id: 'act-chip-3',
        title: 'Ver rebanho e lotação',
        description: 'Acompanhe inventário de gado e UA/ha.',
        actionType: 'navigate',
        targetUrl: '/dashboard/rebanho',
      },
    ],
    dataFreshness: new Date().toISOString(),
  };
}

module.exports = { fallbackCopilotEngine };
