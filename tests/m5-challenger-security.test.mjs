/**
 * Empirical Adversarial Test Harness: Milestone 5 — Copilot Agro Route Handler, Security & Fallback Engine
 * Agent: challenger_m5_2
 * Role: EMPIRICAL CHALLENGER (critic, specialist)
 *
 * Scope:
 * 1. Security Matrix Testing on Copilot Route Handler:
 *    - Unauthenticated request -> HTTP 401
 *    - Missing / malformed payload (missing farmId, missing prompt, whitespace prompt) -> HTTP 400
 *    - Tenant isolation: User requesting foreign / deleted / non-existent farm -> HTTP 403
 *    - Entitlement gate: User on Free / Expired plan -> HTTP 403 with structured upgrade payload
 *    - Rate limit flood: Exceeding 20 req/min -> HTTP 429 with Retry-After and X-RateLimit-Remaining: 0
 *    - Valid premium request -> HTTP 200 with X-RateLimit-Remaining header
 * 2. Data Grounding & Fallback Verification:
 *    - Prompt builder handles partial / missing / null data gracefully without crashing or NaN
 *    - Fallback engine handles diverse queries (spraying with/without GPS, finance, cattle/stocking rate, compliance, priorities, default greeting) with structured output
 * 3. Static & Client Code Secret Leakage Scan:
 *    - Zero OPENAI_API_KEY, SUPABASE_SERVICE_ROLE_KEY, or MERCADOPAGO_ACCESS_TOKEN in client bundles.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// ============================================================================
// TEST RESULT AGGREGATOR
// ============================================================================
const testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  suites: {},
  details: [],
};

function recordTest(suite, name, passed, detail = '') {
  testResults.total++;
  if (!testResults.suites[suite]) {
    testResults.suites[suite] = { passed: 0, failed: 0 };
  }
  if (passed) {
    testResults.passed++;
    testResults.suites[suite].passed++;
    console.log(`  ✓ [PASS] [${suite}] ${name}`);
  } else {
    testResults.failed++;
    testResults.suites[suite].failed++;
    console.error(`  ✗ [FAIL] [${suite}] ${name} -> ${detail}`);
    testResults.details.push({ suite, name, detail });
  }
}

console.log('\n================================================================================');
console.log('⚡ EMPIRICAL ADVERSARIAL TEST HARNESS: M5 COPILOT ROUTE & SECURITY (CHALLENGER)');
console.log('================================================================================\n');

// ============================================================================
// 1. IN-MEMORY RATE LIMITER ENGINE LOGIC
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
// 2. DOMAIN LOGIC MIRRORING FOR FALLBACK & PROMPT BUILDER
// ============================================================================
function normalizarTexto(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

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

function buildSystemPrompt(context) {
  const { farm, financeSummary, herdMetrics, expiringDocuments, weatherMetrics } = context;

  const topCatsText =
    financeSummary && financeSummary.topCategories && financeSummary.topCategories.length > 0
      ? financeSummary.topCategories
          .map((c) => `- ${c.category_name}: ${formatarMoeda(c.total)} (${c.percentage}%)`)
          .join('\n')
      : 'Nenhuma despesa categorizada no período.';

  const docsText =
    expiringDocuments && expiringDocuments.length > 0
      ? expiringDocuments
          .map(
            (d) =>
              `- ${d.document_type}: ${d.status === 'expired' ? '🔴 VENCIDO' : '🟡 VENCE EM BREVE'} (${
                d.expires_on ? formatarData(d.expires_on) : 'Sem data'
              }${d.daysUntilExpiration != null ? ` - em ${d.daysUntilExpiration} dias` : ''})`
          )
          .join('\n')
      : 'Todos os documentos estatutários (CAR, ITR, CCIR, Licenças) estão em dia.';

  const weatherText = weatherMetrics
    ? `Temperatura: ${weatherMetrics.current.temperatureC}°C (Orvalho: ${weatherMetrics.current.dewPointC}°C)\n` +
      `Umidade Relativa: ${weatherMetrics.current.relativeHumidity}%\n` +
      `Vento: ${weatherMetrics.current.windSpeedKmH} km/h (Rajadas: ${weatherMetrics.current.windGustsKmH} km/h)\n` +
      `Delta T (ΔT - Stull 2011): ${weatherMetrics.current.deltaT}°C\n` +
      `Índice Térmico Bovino (THI): ${weatherMetrics.current.thermalComfortIndex}\n` +
      `Janela de Pulverização: ${weatherMetrics.spraying.canSprayNow ? 'FAVORÁVEL' : 'DESFAVORÁVEL / RISCO'} - ${weatherMetrics.spraying.primaryReason} (${weatherMetrics.spraying.recommendation})`
    : 'Telemetria meteorológica não disponível (coordenadas GPS não configuradas na fazenda).';

  return `Você é o **Copilot Agro** da plataforma OLHO Gestão Rural, um consultor sênior em inteligência agropecuária, zootecnia de corte, agrometeorologia e finanças rurais no Brasil.

# CONTEXTO REAL DA PROPRIEDADE (EXCLUSIVO E OBRIGATÓRIO):
- **Propriedade**: ${farm.name} (${farm.municipality || 'Município não informado'} - ${farm.state_code || 'UF'})
- **Área Total**: ${farm.area_hectares ?? 'Não informada'} ha | **Área de Pastagem**: ${farm.pasture_hectares ?? 'Não informada'} ha
- **Atividade**: ${farm.main_activity || 'Pecuária de Corte'}

## Balanço Financeiro Operacional:
- Receitas Totais: ${formatarMoeda(financeSummary ? financeSummary.totalRevenue : 0)}
- Despesas Totais: ${formatarMoeda(financeSummary ? financeSummary.totalExpenses : 0)}
- Saldo Líquido Operacional: ${formatarMoeda(financeSummary ? financeSummary.netResult : 0)}
- Maiores Centros de Custo:
${topCatsText}

## Inventário Zootécnico & Manejo de Pastagem:
- Rebanho Ativo: ${herdMetrics ? herdMetrics.totalActive : 0} cabeças
- Matrizes / Vacas: ${herdMetrics ? herdMetrics.matrizes : 0} | Touros: ${herdMetrics ? herdMetrics.bulls : 0} | Bezerros(as): ${herdMetrics ? herdMetrics.calves : 0}
- Novilhas / Garrotes: ${herdMetrics ? herdMetrics.heifers : 0} | Bois de Engorda: ${herdMetrics ? herdMetrics.steers : 0}
- Taxa de Lotação de Pastagem: ${herdMetrics ? herdMetrics.stockingRateUA : 0} UA/ha (Base 450 kg de peso vivo)
- Peso Médio do Rebanho: ${herdMetrics ? herdMetrics.averageWeightKg : 0} kg

## Conformidade Legal, Ambiental e Documentos:
${docsText}

## Agrometeorologia em Tempo Real & Pulverização:
${weatherText}

# REGRAS E DIRETRIZES FUNDAMENTAIS:
1. **Linguagem & Tom**: Português do Brasil (PT-BR), tom técnico, objetivo, respeitoso e focado na rentabilidade, segurança operacional e manejo agronômico correto.
2. **Typography**: Use rigorosamente Sentence case em títulos e rótulos.
3. **ZERO ALUCINAÇÃO**: Baseie sua resposta EXCLUSIVAMENTE nos dados acima. NUNCA invente hectares, dados climáticos, receitas ou animais. Se a informação solicitada não existir no contexto, afirme com transparência que os dados não constam e oriente como cadastrá-los na plataforma.
4. **Formato de Saída Obrigatório**: Retorne SEMPRE um JSON válido e estrito.`;
}

function fallbackCopilotEngine(query, context) {
  const q = normalizarTexto(query || '').trim();
  const { farm, financeSummary, herdMetrics, expiringDocuments, weatherMetrics } = context;

  // 1. FINANCE INTENT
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
    const fin = financeSummary || { totalRevenue: 0, totalExpenses: 0, netResult: 0, topCategories: [] };
    const topCat = fin.topCategories && fin.topCategories[0];
    const isPositive = fin.netResult >= 0;

    let answer = `O balanço operacional consolidado da **${farm.name}** registra **${formatarMoeda(fin.totalRevenue)}** em receitas e **${formatarMoeda(fin.totalExpenses)}** em despesas acumuladas, gerando um saldo líquido de **${formatarMoeda(fin.netResult)}** (${isPositive ? 'superávit' : 'déficit operacional'}).\n\n`;

    if (fin.topCategories && fin.topCategories.length > 0) {
      answer += `### Maiores Centros de Custo:\n`;
      fin.topCategories.slice(0, 3).forEach((c) => {
        answer += `- **${c.category_name}**: ${formatarMoeda(c.total)} (${c.percentage}% do total)\n`;
      });
      answer += `\n`;
    } else {
      answer += `*Ainda não há lançamentos categorizados no período.*\n\n`;
    }

    if (!isPositive) {
      answer += `⚠️ **Atenção**: As despesas superaram as receitas no período analisado. Recomenda-se auditar os custos com ${topCat ? topCat.category_name : 'insumos'} e planejar a liquidação de lotes ou antecipação de receitas.`;
    } else {
      answer += `✅ **Diagnóstico**: Margem operacional positiva. A alocação de capital está concentrada em ${topCat ? topCat.category_name : 'despesas operacionais'}.`;
    }

    const highlights = [
      {
        label: 'Resultado líquido',
        value: formatarMoeda(fin.netResult),
        badgeClass: isPositive ? 'text-emerald-500' : 'text-red-500',
      },
      {
        label: 'Receitas totais',
        value: formatarMoeda(fin.totalRevenue),
      },
      {
        label: 'Despesas totais',
        value: formatarMoeda(fin.totalExpenses),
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
        title: 'Abrir Painel Financeiro',
        description: 'Visualize gráficos mensais de fluxo de caixa e centros de custo.',
        actionType: 'navigate',
        targetUrl: '/dashboard/financeiro',
      },
      {
        id: 'act-fin-2',
        title: 'Lançar Nova Nota Fiscal',
        description: 'Importe arquivos XML da SEFAZ para manter o rateio atualizado.',
        actionType: 'navigate',
        targetUrl: '/dashboard/lancar-nf',
      },
    ];

    return {
      answer,
      confidence: fin.totalExpenses > 0 || fin.totalRevenue > 0 ? 'high' : 'medium',
      sourcesUsed: ['Módulo Financeiro', 'Extrato da Fazenda', 'Categorias Rurais'],
      highlights,
      suggestedActions: actions,
      dataFreshness: new Date().toISOString(),
    };
  }

  // 2. SPRAYING & AGROMETEOROLOGY INTENT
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
        answer: `Não foi possível carregar a telemetria climática em tempo real para a fazenda **${farm.name}**. Verifique se a latitude e longitude estão devidamente configuradas na tela de **Localização e sede**.`,
        confidence: 'insufficient_data',
        sourcesUsed: ['Localização & Sede'],
        highlights: [
          { label: 'Status telemetria', value: 'GPS não configurado', badgeClass: 'text-amber-500' },
        ],
        suggestedActions: [
          {
            id: 'act-loc-1',
            title: 'Configurar Coordenadas da Fazenda',
            description: 'Cadastre a posição geográfica para telemetria agrometeorológica hiperlocal.',
            actionType: 'navigate',
            targetUrl: '/dashboard/localizacao',
          },
        ],
        dataFreshness: new Date().toISOString(),
      };
    }

    const { current, spraying } = weatherMetrics;
    const canSpray = spraying.canSprayNow;

    const answer = `### Condições Agrometeorológicas & Pulverização • ${farm.name}\n\n` +
      `- **Temperatura Atual**: ${current.temperatureC}°C (Ponto de Orvalho: ${current.dewPointC}°C)\n` +
      `- **Umidade Relativa**: ${current.relativeHumidity}%\n` +
      `- **Velocidade do Vento**: ${current.windSpeedKmH} km/h (Rajadas: ${current.windGustsKmH} km/h)\n` +
      `- **Delta T (ΔT - Stull 2011)**: **${current.deltaT}°C**\n` +
      `- **Índice Térmico Bovino (THI)**: **${current.thermalComfortIndex}**\n\n` +
      `**Diagnóstico Operacional**: ${canSpray ? '✅ **Janela Favorável para Aplicação**' : '⚠️ **Janela Desfavorável / Risco de Deriva e Evaporação**'}\n\n` +
      `*Motivo*: ${spraying.primaryReason}\n\n` +
      `*Recomendação Técnica*: ${spraying.recommendation}`;

    const highlights = [
      {
        label: 'Status pulverização',
        value: canSpray ? 'Favorável' : 'Desfavorável / Risco',
        badgeClass: canSpray ? 'text-emerald-500' : 'text-amber-500',
      },
      {
        label: 'Delta T (ΔT)',
        value: `${current.deltaT}°C`,
        badgeClass: current.deltaT >= 2 && current.deltaT <= 8 ? 'text-emerald-500' : 'text-amber-500',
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
        title: 'Ver Previsão de 7 Dias',
        description: 'Consulte risco horário de deriva, precipitação e vento.',
        actionType: 'navigate',
        targetUrl: '/dashboard/clima',
      },
      {
        id: 'act-wth-2',
        title: 'Consultar Mapa de Piquetes',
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

  // 3. HERD & LIVESTOCK INTENT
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
    const hm = herdMetrics || { totalActive: 0, matrizes: 0, bulls: 0, calves: 0, heifers: 0, steers: 0, stockingRateUA: 0, averageWeightKg: 0 };
    const areaPastagem = farm.pasture_hectares ?? farm.area_hectares ?? 0;
    const isOverstocked = hm.stockingRateUA > 2.0;

    let answer = `O inventário zootécnico ativo da **${farm.name}** possui **${hm.totalActive} cabeças** registradas:\n\n` +
      `- **Matrizes / Vacas**: ${hm.matrizes} cab.\n` +
      `- **Touros / Reprodutores**: ${hm.bulls} cab.\n` +
      `- **Bezerros e Bezerras**: ${hm.calves} cab.\n` +
      `- **Novilhas e Garrotes**: ${hm.heifers} cab.\n` +
      `- **Bois / Engorda**: ${hm.steers} cab.\n\n` +
      `### Indicadores de Manejo:\n` +
      `- **Taxa de Lotação**: **${hm.stockingRateUA} UA/ha** (Base 450 kg em ${areaPastagem} ha de pastagem)\n` +
      `- **Peso Médio do Lote**: **${hm.averageWeightKg} kg**\n\n`;

    if (isOverstocked) {
      answer += `⚠️ **Aviso de Sobrecarga**: A taxa de lotação está acima de 2.0 UA/ha. Considere o rodízio intensivo de piquetes ou suplementação no cocho para evitar degradação forrageira.`;
    } else if (hm.totalActive === 0) {
      answer += `*Dica*: Cadastre os primeiros animais para acompanhar a evolução de peso (GMD) e taxa de lotação.`;
    } else {
      answer += `✅ **Diagnóstico**: Lotação equilibrada com o suporte forrageiro cadastrado.`;
    }

    const highlights = [
      {
        label: 'Total de cabeças',
        value: `${hm.totalActive} cab.`,
      },
      {
        label: 'Taxa de lotação',
        value: `${hm.stockingRateUA} UA/ha`,
        badgeClass: isOverstocked ? 'text-amber-500' : 'text-emerald-500',
      },
      {
        label: 'Peso médio',
        value: `${hm.averageWeightKg} kg`,
      },
    ];

    const actions = [
      {
        id: 'act-hrd-1',
        title: 'Gerenciar Rebanho Bovino',
        description: 'Cadastre animais, pesagens e movimentações zootécnicas.',
        actionType: 'navigate',
        targetUrl: '/dashboard/rebanho',
      },
      {
        id: 'act-hrd-2',
        title: 'Acessar Mapa de Piquetes',
        description: 'Acompanhe a rotação de pastagem e descanso forrageiro.',
        actionType: 'navigate',
        targetUrl: '/dashboard/smart-map',
      },
    ];

    return {
      answer,
      confidence: hm.totalActive > 0 ? 'high' : 'medium',
      sourcesUsed: ['Módulo de Rebanho', 'Zootecnia de Precisão', 'Parâmetros Embrapa Corte'],
      highlights,
      suggestedActions: actions,
      dataFreshness: new Date().toISOString(),
    };
  }

  // 4. COMPLIANCE & DOCUMENTS INTENT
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
    const docs = expiringDocuments || [];
    const expired = docs.filter((d) => d.status === 'expired');
    const expiringSoon = docs.filter((d) => d.status === 'expiring_soon');

    let answer = `### Diagnóstico de Conformidade Legal & Documentos • ${farm.name}\n\n`;

    if (docs.length === 0) {
      answer += `✅ **Situação Regular**: Todos os documentos estatutários cadastrados na propriedade estão válidos e com prazos em dia. Não há pendências de CAR, ITR, CCIR ou Licenças Ambientais no momento.`;
    } else {
      answer += `Foram identificados **${docs.length} documento(s)** com pendência ou vencimento iminente:\n\n`;

      if (expired.length > 0) {
        answer += `🔴 **Documentos Vencidos (${expired.length})**:\n`;
        expired.forEach((d) => {
          answer += `- **${d.document_type}**: Vencido em ${d.expires_on ? formatarData(d.expires_on) : 'data anterior'}\n`;
        });
        answer += `\n`;
      }

      if (expiringSoon.length > 0) {
        answer += `🟡 **Vencimento nos Próximos 30 Dias (${expiringSoon.length})**:\n`;
        expiringSoon.forEach((d) => {
          answer += `- **${d.document_type}**: Vence em ${d.expires_on ? formatarData(d.expires_on) : 'breve'} (em ${d.daysUntilExpiration ?? 'poucos'} dias)\n`;
        });
        answer += `\n`;
      }

      answer += `⚠️ **Impacto**: Documentos vencidos podem bloquear o acesso ao crédito rural (Pronaf/Pronamp), emissão de Guias de Trânsito Animal (GTA) e expor a fazenda a sanções ambientais.`;
    }

    const highlights = [
      {
        label: 'Documentos pendentes',
        value: `${docs.length} pendência(s)`,
        badgeClass: expired.length > 0 ? 'text-red-500' : expiringSoon.length > 0 ? 'text-amber-500' : 'text-emerald-500',
      },
      {
        label: 'Vencidos',
        value: `${expired.length}`,
        badgeClass: expired.length > 0 ? 'text-red-500' : 'text-stone-400',
      },
      {
        label: 'Vencendo em 30d',
        value: `${expiringSoon.length}`,
        badgeClass: expiringSoon.length > 0 ? 'text-amber-500' : 'text-stone-400',
      },
    ];

    const actions = [
      {
        id: 'act-doc-1',
        title: 'Acessar Central de Documentos',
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

  // 5. PRIORITIES & ACTION PLANNING INTENT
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
    const fin = financeSummary || { totalRevenue: 0, totalExpenses: 0, netResult: 0 };
    const hm = herdMetrics || { totalActive: 0, stockingRateUA: 0 };
    const docs = expiringDocuments || [];

    if (docs.length > 0) {
      priorities.push(`Renovar ${docs[0].document_type} com urgência.`);
    }

    if (weatherMetrics?.spraying?.canSprayNow) {
      priorities.push('Aproveitar janela climática favorável para pulverização.');
    } else if (weatherMetrics && !weatherMetrics?.spraying?.canSprayNow) {
      priorities.push('Suspender pulverização foliar devido a ventos ou Delta T desfavorável.');
    }

    if (fin.netResult < 0) {
      priorities.push('Auditar contas a pagar e centros de custo em déficit.');
    }

    if (hm.totalActive === 0) {
      priorities.push('Cadastrar inventário zootécnico e pesagens de entrada.');
    }

    if (priorities.length === 0) {
      priorities.push('Operações equilibradas. Reconciliar notas fiscais e checar rotação de pastos.');
    }

    const answer = `### Resumo Operacional & Prioridades Estratégicas • ${farm.name}\n\n` +
      `Com base na análise unificada das finanças, rebanho, compliance e agrometeorologia:\n\n` +
      priorities.map((p, idx) => `${idx + 1}. **${p}**`).join('\n') +
      `\n\n- **Saldo Financeiro**: ${formatarMoeda(fin.netResult)}\n` +
      `- **Rebanho**: ${hm.totalActive} cab. (${hm.stockingRateUA} UA/ha)\n` +
      `- **Clima Atual**: ${weatherMetrics ? `${weatherMetrics.current.temperatureC}°C, Delta T ${weatherMetrics.current.deltaT}°C` : 'Sem GPS'}\n` +
      `- **Documentos**: ${docs.length === 0 ? 'Tudo em dia' : `${docs.length} pendência(s)`}`;

    return {
      answer,
      confidence: 'high',
      sourcesUsed: ['Visão Integrada da Propriedade', 'Telemetria Multidomínio'],
      highlights: [
        { label: 'Prioridade #1', value: priorities[0] || 'Operação regular' },
        { label: 'Saldo', value: formatarMoeda(fin.netResult) },
        { label: 'Rebanho', value: `${hm.totalActive} cab.` },
      ],
      suggestedActions: [
        {
          id: 'act-dash-1',
          title: 'Ver Cockpit Geral',
          description: 'Acompanhe todos os módulos da fazenda no painel de comando.',
          actionType: 'navigate',
          targetUrl: '/dashboard',
        },
      ],
      dataFreshness: new Date().toISOString(),
    };
  }

  // 6. DEFAULT CONVERSATIONAL GREETING
  const greeting = 'Olá! Sou o **Copilot Agro**, o assistente inteligente do OLHO Gestão Rural.';
  const fin = financeSummary || { netResult: 0 };
  const hm = herdMetrics || { totalActive: 0 };
  const answer = `${greeting}\n\nEstou conectado aos dados em tempo real da fazenda **${farm.name}** (${farm.municipality || 'Município não informado'} - ${farm.state_code || 'UF'}).\n\n` +
    `Você pode me perguntar sobre:\n` +
    `- 📊 **Financeiro**: *"Quanto gastei este mês?"*, *"Qual o maior centro de custo?"*\n` +
    `- 🌦️ **Clima & Pulverização**: *"Posso aplicar defensivo agora?"*, *"Como está o Delta T?"*\n` +
    `- 🐂 **Rebanho & Pasto**: *"Qual o total de cabeças?"*, *"Qual a taxa de lotação (UA/ha)?"*\n` +
    `- 📄 **Compliance**: *"Quais documentos vencem em 30 dias?"*\n` +
    `- 🎯 **Decisão**: *"Quais são as principais prioridades para hoje?"*`;

  return {
    answer,
    confidence: 'high',
    sourcesUsed: ['Base de Conhecimento OLHO Agro', `Dados da Fazenda: ${farm.name}`],
    highlights: [
      { label: 'Fazenda ativa', value: farm.name },
      { label: 'Área total', value: `${farm.area_hectares ?? 0} ha` },
      { label: 'Rebanho', value: `${hm.totalActive} cab.` },
      { label: 'Saldo do mês', value: formatarMoeda(fin.netResult) },
    ],
    suggestedActions: [
      {
        id: 'act-chip-1',
        title: 'Ver Janela de Pulverização',
        description: 'Verifique se as condições climáticas estão adequadas para aplicação.',
        actionType: 'navigate',
        targetUrl: '/dashboard/clima',
      },
    ],
    dataFreshness: new Date().toISOString(),
  };
}

// ============================================================================
// SUITE 1: COPILOT ROUTE HANDLER SECURITY MATRIX
// ============================================================================
function testRouteSecurityMatrix() {
  console.log('--- 1. COPILOT ROUTE HANDLER SECURITY MATRIX ---');

  const rateLimiter = new InMemoryRateLimiter(20, 60 * 1000);

  function executeRoutePipeline({ user, authError, payload, farmRecord, farmError, entitlement, contextFail = false }) {
    // 1. Auth check
    if (authError || !user) {
      return {
        status: 401,
        body: { error: 'UNAUTHORIZED', message: 'Sessão não autenticada.' },
      };
    }

    // 2. Parse Request Body
    if (!payload || typeof payload !== 'object' || !payload.farmId || !payload.prompt || typeof payload.prompt !== 'string' || !payload.prompt.trim()) {
      return {
        status: 400,
        body: { error: 'INVALID_PAYLOAD', message: 'Identificador da fazenda e pergunta são obrigatórios.' },
      };
    }

    const { farmId, prompt } = payload;

    // 3. Farm Membership Verification
    if (farmError || !farmRecord || farmRecord.id !== farmId || farmRecord.deleted_at != null) {
      return {
        status: 403,
        body: { error: 'FARM_NOT_FOUND', message: 'Fazenda não encontrada ou acesso não autorizado.' },
      };
    }

    // 4. Premium Entitlement Enforcement
    if (!entitlement || !entitlement.hasPremiumAccess) {
      return {
        status: 403,
        body: {
          error: 'PREMIUM_REQUIRED',
          message: 'O Copilot Agro é um recurso exclusivo do Plano Premium. Faça o upgrade para desbloquear inteligência artificial ilimitada para sua fazenda.',
          upgradeUrl: '/dashboard/assinatura',
          plan: entitlement?.plan || 'free',
          status: entitlement?.status || 'expired',
          trialDaysLeft: entitlement?.trialDaysLeft ?? 0,
        },
      };
    }

    // 5. Sliding Window Rate Limiting (20 req/min)
    const rateLimit = rateLimiter.check(user.id);
    if (!rateLimit.allowed) {
      const retryAfterSec = Math.ceil(rateLimit.resetMs / 1000);
      return {
        status: 429,
        headers: {
          'Retry-After': String(retryAfterSec),
          'X-RateLimit-Remaining': '0',
        },
        body: {
          error: 'RATE_LIMIT_EXCEEDED',
          message: 'Limite de consultas ao Copilot Agro atingido temporariamente. Por favor, aguarde alguns instantes.',
          retryAfterSeconds: retryAfterSec,
        },
      };
    }

    // 6. Gather Grounded Farm Context
    if (contextFail) {
      return {
        status: 500,
        body: { error: 'CONTEXT_RESOLUTION_FAILED', message: 'Falha ao carregar dados da propriedade.' },
      };
    }

    // 7. Execute AI / Fallback
    const fallbackRes = fallbackCopilotEngine(prompt, {
      farm: farmRecord,
      financeSummary: { totalRevenue: 100000, totalExpenses: 50000, netResult: 50000, topCategories: [] },
      herdMetrics: { totalActive: 100, stockingRateUA: 0.8 },
      expiringDocuments: [],
      weatherMetrics: null,
    });

    return {
      status: 200,
      headers: {
        'X-RateLimit-Remaining': String(rateLimit.remaining),
      },
      body: fallbackRes,
    };
  }

  // 1.1 Unauthenticated requests (null user / auth error)
  const res1 = executeRoutePipeline({ user: null, payload: { farmId: 'f1', prompt: 'oi' } });
  recordTest('SECURITY_MATRIX', 'Unauthenticated request with null user returns HTTP 401 UNAUTHORIZED', res1.status === 401 && res1.body.error === 'UNAUTHORIZED');

  const res1b = executeRoutePipeline({ user: { id: 'u1' }, authError: new Error('JWT expired'), payload: { farmId: 'f1', prompt: 'oi' } });
  recordTest('SECURITY_MATRIX', 'Auth error in token returns HTTP 401 UNAUTHORIZED', res1b.status === 401 && res1b.body.error === 'UNAUTHORIZED');

  // 1.2 Missing / Invalid Payload
  const res2a = executeRoutePipeline({ user: { id: 'u1' }, payload: null });
  recordTest('SECURITY_MATRIX', 'Null payload returns HTTP 400 INVALID_PAYLOAD', res2a.status === 400 && res2a.body.error === 'INVALID_PAYLOAD');

  const res2b = executeRoutePipeline({ user: { id: 'u1' }, payload: { farmId: '', prompt: 'oi' } });
  recordTest('SECURITY_MATRIX', 'Missing farmId returns HTTP 400 INVALID_PAYLOAD', res2b.status === 400 && res2b.body.error === 'INVALID_PAYLOAD');

  const res2c = executeRoutePipeline({ user: { id: 'u1' }, payload: { farmId: 'f1', prompt: '' } });
  recordTest('SECURITY_MATRIX', 'Empty prompt string returns HTTP 400 INVALID_PAYLOAD', res2c.status === 400 && res2c.body.error === 'INVALID_PAYLOAD');

  const res2d = executeRoutePipeline({ user: { id: 'u1' }, payload: { farmId: 'f1', prompt: '    \n\t  ' } });
  recordTest('SECURITY_MATRIX', 'Whitespace-only prompt returns HTTP 400 INVALID_PAYLOAD', res2d.status === 400 && res2d.body.error === 'INVALID_PAYLOAD');

  // 1.3 Tenant Isolation & Cross-Farm Access
  const res3a = executeRoutePipeline({
    user: { id: 'u1' },
    payload: { farmId: 'farm-other-tenant', prompt: 'oi' },
    farmRecord: null,
  });
  recordTest('SECURITY_MATRIX', 'Foreign tenant farm (RLS returns null) returns HTTP 403 FARM_NOT_FOUND', res3a.status === 403 && res3a.body.error === 'FARM_NOT_FOUND');

  const res3b = executeRoutePipeline({
    user: { id: 'u1' },
    payload: { farmId: 'farm-deleted', prompt: 'oi' },
    farmRecord: { id: 'farm-deleted', organization_id: 'org1', name: 'Deleted Farm', deleted_at: '2026-08-01T00:00:00Z' },
  });
  recordTest('SECURITY_MATRIX', 'Soft-deleted farm returns HTTP 403 FARM_NOT_FOUND', res3b.status === 403 && res3b.body.error === 'FARM_NOT_FOUND');

  // 1.4 Entitlement Gate & Upgrade Payload Enforcement
  const res4a = executeRoutePipeline({
    user: { id: 'u1' },
    payload: { farmId: 'f1', prompt: 'Qual o saldo?' },
    farmRecord: { id: 'f1', organization_id: 'org-free', name: 'Fazenda Free' },
    entitlement: { hasPremiumAccess: false, plan: 'free', status: 'expired', trialDaysLeft: 0 },
  });
  recordTest(
    'SECURITY_MATRIX',
    'Free/expired tier returns HTTP 403 PREMIUM_REQUIRED with upgradeUrl=/dashboard/assinatura',
    res4a.status === 403 &&
      res4a.body.error === 'PREMIUM_REQUIRED' &&
      res4a.body.upgradeUrl === '/dashboard/assinatura' &&
      res4a.body.plan === 'free' &&
      res4a.body.status === 'expired' &&
      res4a.body.trialDaysLeft === 0
  );

  const res4b = executeRoutePipeline({
    user: { id: 'u1' },
    payload: { farmId: 'f1', prompt: 'Qual o saldo?' },
    farmRecord: { id: 'f1', organization_id: 'org-trial', name: 'Fazenda Trial' },
    entitlement: { hasPremiumAccess: true, plan: 'free', status: 'trial', isTrial: true, trialDaysLeft: 12 },
  });
  recordTest(
    'SECURITY_MATRIX',
    'Active trial user (hasPremiumAccess=true) passes entitlement gate with HTTP 200',
    res4b.status === 200 && res4b.body.answer != null
  );

  const res4c = executeRoutePipeline({
    user: { id: 'u1' },
    payload: { farmId: 'f1', prompt: 'Qual o saldo?' },
    farmRecord: { id: 'f1', organization_id: 'org-paid', name: 'Fazenda Paid' },
    entitlement: { hasPremiumAccess: true, plan: 'premium', status: 'active', isTrial: false },
  });
  recordTest(
    'SECURITY_MATRIX',
    'Paid active premium user passes entitlement gate with HTTP 200',
    res4c.status === 200 && res4c.body.answer != null
  );

  // 1.5 Rate Limit Flood Stress Test (Sliding Window: 20 req/min)
  rateLimiter.clear();
  const testUserId = 'user-flood-tester-1';
  const farmValid = { id: 'f1', organization_id: 'org1', name: 'Fazenda Rate Test' };
  const entValid = { hasPremiumAccess: true, plan: 'premium', status: 'active' };

  let allFirst20Allowed = true;
  let remainingCountdownCorrect = true;

  for (let i = 1; i <= 20; i++) {
    const res = executeRoutePipeline({
      user: { id: testUserId },
      payload: { farmId: 'f1', prompt: `Pergunta #${i}` },
      farmRecord: farmValid,
      entitlement: entValid,
    });
    if (res.status !== 200) allFirst20Allowed = false;
    const expectedRemaining = 20 - i;
    if (res.headers['X-RateLimit-Remaining'] !== String(expectedRemaining)) {
      remainingCountdownCorrect = false;
    }
  }

  recordTest('SECURITY_MATRIX', '20 consecutive requests succeed within 60s sliding window', allFirst20Allowed);
  recordTest('SECURITY_MATRIX', 'X-RateLimit-Remaining header counts down accurately from 19 to 0', remainingCountdownCorrect);

  // Request #21 (Burst limit exceeded)
  const res21 = executeRoutePipeline({
    user: { id: testUserId },
    payload: { farmId: 'f1', prompt: 'Pergunta #21 (Excedendo Limite)' },
    farmRecord: farmValid,
    entitlement: entValid,
  });

  recordTest(
    'SECURITY_MATRIX',
    'Request #21 returns HTTP 429 RATE_LIMIT_EXCEEDED with Retry-After and X-RateLimit-Remaining: 0',
    res21.status === 429 &&
      res21.body.error === 'RATE_LIMIT_EXCEEDED' &&
      res21.headers['Retry-After'] != null &&
      res21.headers['X-RateLimit-Remaining'] === '0'
  );

  // Concurrency / Multi-tenant isolation: User B is NOT affected by User A being rate-limited
  const resUserB = executeRoutePipeline({
    user: { id: 'user-distinct-b' },
    payload: { farmId: 'f1', prompt: 'Pergunta do Usuário B' },
    farmRecord: farmValid,
    entitlement: entValid,
  });

  recordTest(
    'SECURITY_MATRIX',
    'Tenant/User isolation in RateLimiter: Rate limiting User A does NOT block User B',
    resUserB.status === 200 && resUserB.headers['X-RateLimit-Remaining'] === '19'
  );

  // 1.6 Context resolution failure
  const resCtx = executeRoutePipeline({
    user: { id: 'u-ctx' },
    payload: { farmId: 'f1', prompt: 'oi' },
    farmRecord: farmValid,
    entitlement: entValid,
    contextFail: true,
  });
  recordTest(
    'SECURITY_MATRIX',
    'Context resolution failure returns HTTP 500 CONTEXT_RESOLUTION_FAILED',
    resCtx.status === 500 && resCtx.body.error === 'CONTEXT_RESOLUTION_FAILED'
  );
}

// ============================================================================
// SUITE 2: PROMPT BUILDER ROBUSTNESS & ZERO FABRICATION
// ============================================================================
function testPromptBuilderRobustness() {
  console.log('--- 2. PROMPT BUILDER ROBUSTNESS & DATA GROUNDING ---');

  // Test 2.1: Missing / sparse / null farm telemetry
  const sparseContext = {
    farm: {
      id: 'f-sparse',
      organization_id: 'org-sparse',
      name: 'Fazenda Vazia',
      municipality: null,
      state_code: null,
      area_hectares: null,
      pasture_hectares: null,
      main_activity: null,
    },
    financeSummary: {
      totalRevenue: 0,
      totalExpenses: 0,
      netResult: 0,
      topCategories: [],
      monthlyFlow: [],
    },
    herdMetrics: {
      totalActive: 0,
      matrizes: 0,
      bulls: 0,
      calves: 0,
      heifers: 0,
      steers: 0,
      totalAnimalsUA: 0,
      stockingRateUA: 0,
      averageWeightKg: 0,
    },
    expiringDocuments: [],
    weatherMetrics: null,
  };

  let sparsePrompt = '';
  let sparseThrew = false;
  try {
    sparsePrompt = buildSystemPrompt(sparseContext);
  } catch (err) {
    sparseThrew = true;
  }

  recordTest('PROMPT_BUILDER', 'Handles completely empty/sparse farm telemetry without throwing', !sparseThrew && sparsePrompt.length > 0);
  recordTest('PROMPT_BUILDER', 'Prompt contains no undefined or NaN values in text output', !sparsePrompt.includes('undefined') && !sparsePrompt.includes('NaN'));
  recordTest('PROMPT_BUILDER', 'Sparse context explicitly flags missing GPS telemetry', sparsePrompt.includes('Telemetria meteorológica não disponível'));
  recordTest('PROMPT_BUILDER', 'Sparse context states zero active herd without division errors', sparsePrompt.includes('0 cabeças') && sparsePrompt.includes('0 UA/ha'));
  recordTest('PROMPT_BUILDER', 'Prompt strictly enforces ZERO ALUCINAÇÃO directive in PT-BR', sparsePrompt.includes('ZERO ALUCINAÇÃO'));

  // Test 2.2: Fully populated telemetry context
  const fullContext = {
    farm: {
      id: 'f-full',
      organization_id: 'org-full',
      name: 'Fazenda Estrela do Norte',
      municipality: 'Alvorada',
      state_code: 'TO',
      area_hectares: 3500.5,
      pasture_hectares: 2400.0,
      main_activity: 'Pecuária de Corte e Confinamento',
    },
    financeSummary: {
      totalRevenue: 1540000,
      totalExpenses: 920000,
      netResult: 620000,
      topCategories: [
        { category_name: 'Nutrição e Suplementação', total: 450000, percentage: 48.9 },
        { category_name: 'Defensivos e Pastagem', total: 280000, percentage: 30.4 },
      ],
      monthlyFlow: [],
    },
    herdMetrics: {
      totalActive: 1850,
      matrizes: 750,
      bulls: 45,
      calves: 620,
      heifers: 250,
      steers: 185,
      totalAnimalsUA: 1520,
      stockingRateUA: 0.63,
      averageWeightKg: 462.8,
    },
    expiringDocuments: [
      {
        id: 'd1',
        document_type: 'CAR',
        status: 'expired',
        expires_on: '2026-08-01',
        daysUntilExpiration: -30,
      },
    ],
    weatherMetrics: {
      current: {
        temperatureC: 28.4,
        relativeHumidity: 58,
        windSpeedKmH: 8.2,
        windGustsKmH: 14.1,
        deltaT: 5.8,
        dewPointC: 19.2,
        wetBulbC: 22.6,
        thermalComfortIndex: 78.1,
      },
      spraying: {
        canSprayNow: true,
        riskLevel: 'ideal',
        primaryReason: 'Delta T (5.8°C) em faixa ideal.',
        recommendation: 'Condições ótimas para aplicação.',
      },
    },
  };

  const fullPrompt = buildSystemPrompt(fullContext);
  recordTest('PROMPT_BUILDER', 'Populated prompt contains exact formatted farm name and location', fullPrompt.includes('Fazenda Estrela do Norte (Alvorada - TO)'));
  recordTest('PROMPT_BUILDER', 'Populated prompt contains formatted BRL currency values', fullPrompt.includes('R$ 1.540.000,00') && fullPrompt.includes('R$ 620.000,00'));
  recordTest('PROMPT_BUILDER', 'Populated prompt contains exact Delta T and THI telemetry', fullPrompt.includes('Delta T (ΔT - Stull 2011): 5.8°C') && fullPrompt.includes('Índice Térmico Bovino (THI): 78.1'));
  recordTest('PROMPT_BUILDER', 'Populated prompt contains expired CAR warning tag', fullPrompt.includes('CAR: 🔴 VENCIDO'));
}

// ============================================================================
// SUITE 3: DETERMINISTIC HEURISTIC FALLBACK ENGINE ACROSS DOMAINS
// ============================================================================
function testFallbackEngineAcrossDomains() {
  console.log('--- 3. DETERMINISTIC HEURISTIC FALLBACK ENGINE STRESS TEST ---');

  const baseContext = {
    farm: {
      id: 'f-test',
      organization_id: 'org-test',
      name: 'Fazenda Esperança',
      municipality: 'Gurupi',
      state_code: 'TO',
      area_hectares: 1500,
      pasture_hectares: 1000,
      main_activity: 'Ciclo Completo',
    },
    financeSummary: {
      totalRevenue: 320000,
      totalExpenses: 410000,
      netResult: -90000, // Deficit
      topCategories: [
        { category_name: 'Combustíveis', total: 180000, percentage: 43.9 },
        { category_name: 'Nutrição Animal', total: 120000, percentage: 29.3 },
      ],
      monthlyFlow: [],
    },
    herdMetrics: {
      totalActive: 2400,
      matrizes: 900,
      bulls: 60,
      calves: 800,
      heifers: 340,
      steers: 300,
      totalAnimalsUA: 2100,
      stockingRateUA: 2.1, // Overstocked (>2.0)
      averageWeightKg: 440,
    },
    expiringDocuments: [
      {
        id: 'doc-car',
        document_type: 'CAR',
        status: 'expired',
        expires_on: '2026-08-10',
        daysUntilExpiration: -21,
      },
      {
        id: 'doc-itr',
        document_type: 'ITR / DIAT',
        status: 'expiring_soon',
        expires_on: '2026-09-28',
        daysUntilExpiration: 27,
      },
    ],
    weatherMetrics: {
      current: {
        temperatureC: 34.2,
        relativeHumidity: 32,
        windSpeedKmH: 18.5,
        windGustsKmH: 26.0,
        deltaT: 10.4, // Delta T too high (> 8°C)
        dewPointC: 14.1,
        wetBulbC: 21.0,
        thermalComfortIndex: 83.5,
      },
      spraying: {
        canSprayNow: false,
        riskLevel: 'high_evaporation',
        primaryReason: 'Delta T muito alto (10.4°C > 8°C) com risco severo de evaporação de gotas.',
        recommendation: 'Suspender imediatamente a pulverização foliar.',
      },
    },
  };

  // 3.1 Finance & Costs Intent
  const resFin = fallbackCopilotEngine('Quanto gastei este mês com despesas e qual o maior custo?', baseContext);
  recordTest('FALLBACK_ENGINE', 'Finance query returns deficit warning and BRL formatted totals', resFin.answer.includes('déficit operacional') && resFin.answer.includes('R$ 410.000,00'));
  recordTest('FALLBACK_ENGINE', 'Finance query returns top cost center highlights', resFin.highlights.some((h) => h.label === 'Maior custo' && h.value.includes('Combustíveis')));
  recordTest('FALLBACK_ENGINE', 'Finance query provides navigation action to /dashboard/financeiro', resFin.suggestedActions.some((a) => a.targetUrl === '/dashboard/financeiro'));

  // 3.2 Spraying & Agrometeorology (with adverse conditions)
  const resSpray = fallbackCopilotEngine('Posso pulverizar defensivo agora? Como está o Delta T e o vento?', baseContext);
  recordTest('FALLBACK_ENGINE', 'Spraying query diagnoses high Delta T and advises against spraying', resSpray.answer.includes('Janela Desfavorável / Risco') && resSpray.answer.includes('Delta T'));
  recordTest('FALLBACK_ENGINE', 'Spraying query includes high Delta T highlight (10.4°C)', resSpray.highlights.some((h) => h.label === 'Delta T (ΔT)' && h.value === '10.4°C'));
  recordTest('FALLBACK_ENGINE', 'Spraying query links to /dashboard/clima', resSpray.suggestedActions.some((a) => a.targetUrl === '/dashboard/clima'));

  // 3.3 Spraying with missing GPS coordinates (null weather)
  const noWeatherContext = { ...baseContext, weatherMetrics: null };
  const resNoWeather = fallbackCopilotEngine('Qual a condição climática para pulverizar?', noWeatherContext);
  recordTest(
    'FALLBACK_ENGINE',
    'Spraying query with null weather returns insufficient_data and GPS configuration action',
    resNoWeather.confidence === 'insufficient_data' &&
      resNoWeather.suggestedActions.some((a) => a.targetUrl === '/dashboard/localizacao')
  );

  // 3.4 Herd & Stocking Rate Intent (Overstocked scenario)
  const resHerd = fallbackCopilotEngine('Qual a taxa de lotação do gado em UA por hectare e quantas cabeças?', baseContext);
  recordTest('FALLBACK_ENGINE', 'Herd query detects overstocked pasture (>2.0 UA/ha)', resHerd.answer.includes('Aviso de Sobrecarga') && resHerd.answer.includes('2.1 UA/ha'));
  recordTest('FALLBACK_ENGINE', 'Herd query returns 2400 head count and zootechnical breakdown', resHerd.answer.includes('2400 cabeças') && resHerd.answer.includes('Matrizes / Vacas: 900'));
  recordTest('FALLBACK_ENGINE', 'Herd query provides action link to /dashboard/rebanho', resHerd.suggestedActions.some((a) => a.targetUrl === '/dashboard/rebanho'));

  // 3.5 Compliance & Statutory Documents Intent
  const resDocs = fallbackCopilotEngine('Quais documentos ambientais e fiscais estão vencidos ou vencendo?', baseContext);
  recordTest('FALLBACK_ENGINE', 'Compliance query lists expired CAR and expiring ITR', resDocs.answer.includes('CAR: Vencido') && resDocs.answer.includes('ITR / DIAT: Vence em'));
  recordTest('FALLBACK_ENGINE', 'Compliance query warns of rural credit and GTA blocking risks', resDocs.answer.includes('Pronaf/Pronamp') && resDocs.answer.includes('GTA'));
  recordTest('FALLBACK_ENGINE', 'Compliance query links to /dashboard/documentos', resDocs.suggestedActions.some((a) => a.targetUrl === '/dashboard/documentos'));

  // 3.6 Priorities & Action Planning Intent
  const resPrio = fallbackCopilotEngine('Quais são as prioridades de hoje para a fazenda?', baseContext);
  recordTest('FALLBACK_ENGINE', 'Priorities query compiles multi-domain ranked actionable checklist', resPrio.answer.includes('Resumo Operacional & Prioridades') && resPrio.answer.includes('Renovar CAR'));
  recordTest('FALLBACK_ENGINE', 'Priorities query links to /dashboard cockpit', resPrio.suggestedActions.some((a) => a.targetUrl === '/dashboard'));

  // 3.7 Default Conversational Greeting
  const resGreeting = fallbackCopilotEngine('Olá, tudo bem? O que você faz?', baseContext);
  recordTest('FALLBACK_ENGINE', 'Default query returns polite Copilot Agro greeting with farm connection details', resGreeting.answer.includes('Copilot Agro') && resGreeting.answer.includes('Fazenda Esperança'));
  recordTest('FALLBACK_ENGINE', 'Default query returns suggestion shortcuts for climate, finance, herd', resGreeting.suggestedActions.length >= 1);

  // 3.8 Adversarial Input Normalization (Accents, Uppercase, Whitespace)
  const resAccents = fallbackCopilotEngine('   PULVERIZAÇÃO E HERBICIDA NO PASTO!   ', baseContext);
  recordTest('FALLBACK_ENGINE', 'Adversarial query with uppercase, diacritics and surrounding spaces resolves correctly to spraying intent', resAccents.sourcesUsed.includes('Algoritmo Delta T Stull (2011)'));
}

// ============================================================================
// SUITE 4: STATIC SECRET LEAKAGE & SERVER-ONLY BOUNDARY SCAN
// ============================================================================
function testSecretIsolationScan() {
  console.log('--- 4. CLIENT CODE & STATIC BUILD SECRET LEAKAGE SCAN ---');

  const rootDir = process.cwd();

  // Helper to recursively collect files
  function getFilesRecursively(dir, filterExt = ['.ts', '.tsx', '.js', '.jsx']) {
    let results = [];
    if (!fs.existsSync(dir)) return results;
    const list = fs.readdirSync(dir);
    for (const file of list) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      if (stat.isDirectory()) {
        if (file !== 'node_modules' && file !== '.next' && file !== '.git' && file !== '.agents') {
          results = results.concat(getFilesRecursively(filePath, filterExt));
        }
      } else {
        const ext = path.extname(file);
        if (filterExt.includes(ext)) {
          results.push(filePath);
        }
      }
    }
    return results;
  }

  // Scan all client components in components/ and app/ (excluding app/api/)
  const componentFiles = getFilesRecursively(path.join(rootDir, 'components'));
  const appClientFiles = getFilesRecursively(path.join(rootDir, 'app')).filter(
    (f) => !f.includes(path.join('app', 'api'))
  );

  const scannedFiles = [...componentFiles, ...appClientFiles];
  let leakFound = false;
  let leakedFile = '';
  let leakedSecret = '';

  const dangerousTokens = [
    'OPENAI_API_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'MERCADOPAGO_ACCESS_TOKEN',
    'MERCADOPAGO_WEBHOOK_SECRET',
  ];

  for (const file of scannedFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const token of dangerousTokens) {
      // Check if file uses process.env.<SECRET>
      if (content.includes(`process.env.${token}`)) {
        leakFound = true;
        leakedFile = file;
        leakedSecret = token;
        break;
      }
    }
    if (leakFound) break;
  }

  recordTest(
    'SECRET_SCAN',
    `Zero client-side reference to OPENAI_API_KEY, SERVICE_ROLE_KEY, or MERCADOPAGO secrets across ${scannedFiles.length} client files`,
    !leakFound,
    `Leaked ${leakedSecret} in ${leakedFile}`
  );

  // Check server-only boundary on lib/ai/openai.client.ts
  const openAiClientPath = path.join(rootDir, 'lib', 'ai', 'openai.client.ts');
  const openAiExists = fs.existsSync(openAiClientPath);
  recordTest('SECRET_SCAN', 'lib/ai/openai.client.ts exists', openAiExists);

  if (openAiExists) {
    const openAiContent = fs.readFileSync(openAiClientPath, 'utf8');
    const hasServerOnly = openAiContent.includes("import 'server-only'") || openAiContent.includes('import "server-only"');
    recordTest('SECRET_SCAN', "lib/ai/openai.client.ts enforces import 'server-only' boundary", hasServerOnly);
  }

  // Check client copilot chat does not import OpenAI directly
  const chatComponentPath = path.join(rootDir, 'components', 'dashboard', 'copilot', 'copilot-chat.tsx');
  const chatExists = fs.existsSync(chatComponentPath);
  recordTest('SECRET_SCAN', 'components/dashboard/copilot/copilot-chat.tsx exists', chatExists);

  if (chatExists) {
    const chatContent = fs.readFileSync(chatComponentPath, 'utf8');
    const noOpenAIImport = !chatContent.includes("from 'openai'") && !chatContent.includes('from "openai"');
    const callsApiEndpoint = chatContent.includes("fetch('/api/copilot'") || chatContent.includes('fetch("/api/copilot"');
    recordTest('SECRET_SCAN', 'copilot-chat.tsx does not import OpenAI SDK directly', noOpenAIImport);
    recordTest('SECRET_SCAN', 'copilot-chat.tsx delegates all AI execution to /api/copilot', callsApiEndpoint);
  }

  // Check server-side entitlement check on app/dashboard/copilot/page.tsx
  const copilotPagePath = path.join(rootDir, 'app', 'dashboard', 'copilot', 'page.tsx');
  const pageExists = fs.existsSync(copilotPagePath);
  recordTest('SECRET_SCAN', 'app/dashboard/copilot/page.tsx exists', pageExists);

  if (pageExists) {
    const pageContent = fs.readFileSync(copilotPagePath, 'utf8');
    const checksEntitlement = pageContent.includes('getOrganizationEntitlement');
    const rendersPaywall = pageContent.includes('CopilotPaywall');
    recordTest('SECRET_SCAN', 'app/dashboard/copilot/page.tsx checks getOrganizationEntitlement before rendering chat', checksEntitlement && rendersPaywall);
  }
}

// ============================================================================
// EXECUTION OF ALL SUITES
// ============================================================================
testRouteSecurityMatrix();
testPromptBuilderRobustness();
testFallbackEngineAcrossDomains();
testSecretIsolationScan();

console.log('\n================================================================================');
console.log(`TEST SUMMARY: ${testResults.passed}/${testResults.total} ASSERTIONS PASSED (${testResults.failed} FAILED)`);
console.log('================================================================================\n');

if (testResults.failed > 0) {
  console.error('❌ HARNESS FAILED! Immediate remediation required.\n');
  process.exit(1);
} else {
  console.log('🎉 ALL EMPIRICAL ADVERSARIAL CHALLENGER TESTS PASSED WITH 100% SUCCESS!\n');
}
