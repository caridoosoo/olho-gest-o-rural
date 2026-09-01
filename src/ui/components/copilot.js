/**
 * OLHO Agricultural Copilot & Intelligence Engine
 * Version: 2.0.0
 * Architecture: Context-Aware Agro AI Operational Assistant & Query Parser
 */

import { getState } from '../../core/state.js';
import { formatarMoeda } from '../../utils/formatters.js';
import { normalizarTexto } from '../../utils/parsers.js';
import { navigate } from '../../core/router.js';
import { computeNextBestActions } from './next-best-action.js';

/**
 * Parses user natural language query and computes structured response from farm state.
 * @param {string} query
 * @param {Object} [providedState=null]
 * @returns {Object}
 */
export function processCopilotQuery(query, providedState = null) {
  const state = providedState || getState();
  const q = normalizarTexto(query || '').trim();

  // 1. Financial: Specific Category Expense
  if (q.includes('gastei') || q.includes('gasto') || q.includes('custo') || q.includes('despesa com')) {
    const entries = state.finance?.entries || [];
    const despesas = entries.filter(e => e.tipo !== 'receita');

    // Look for matching category in query
    const foundEntry = despesas.find(e => {
      const catNorm = normalizarTexto(e.categoriaNome || '');
      return catNorm.split(' ').some(word => word.length > 3 && q.includes(word));
    });

    if (foundEntry) {
      const catNome = foundEntry.categoriaNome;
      const catNorm = normalizarTexto(catNome);
      const matchingEntries = despesas.filter(e => normalizarTexto(e.categoriaNome) === catNorm);
      const totalCat = matchingEntries.reduce((s, e) => s + (e.valor || 0), 0);

      return {
        query,
        intent: 'FINANCE_CATEGORY',
        textResponse: `Você possui um total registrado de ${formatarMoeda(totalCat)} na categoria "${catNome}" (${matchingEntries.length} lançamento(s)).`,
        highlights: [
          { label: 'Categoria', value: catNome },
          { label: 'Total Gasto', value: formatarMoeda(totalCat), badgeClass: 'text-danger' },
          { label: 'Lançamentos', value: String(matchingEntries.length) }
        ],
        actionLink: { label: 'Ver Detalhes nos Relatórios', view: 'relatorios' }
      };
    }
  }

  // 2. Financial: General Summary & Balances
  if (q.includes('financeiro') || q.includes('resumo') || q.includes('faturamento') || q.includes('lucro') || q.includes('saldo') || q.includes('receita')) {
    const entries = state.finance?.entries || [];
    const despesas = entries.filter(e => e.tipo !== 'receita').reduce((s, e) => s + (e.valor || 0), 0);
    const receitas = entries.filter(e => e.tipo === 'receita').reduce((s, e) => s + (e.valor || 0), 0);
    const saldo = receitas - despesas;

    return {
      query,
      intent: 'FINANCE_SUMMARY',
      textResponse: `O balanço consolidado da sua fazenda registra ${formatarMoeda(receitas)} em receitas e ${formatarMoeda(despesas)} em despesas operacionais, resultando em um saldo líquido de ${formatarMoeda(saldo)}.`,
      highlights: [
        { label: 'Total Receitas', value: formatarMoeda(receitas), badgeClass: 'text-success' },
        { label: 'Total Despesas', value: formatarMoeda(despesas), badgeClass: 'text-danger' },
        { label: 'Saldo Líquido', value: formatarMoeda(saldo), badgeClass: saldo >= 0 ? 'text-success' : 'text-danger' }
      ],
      actionLink: { label: 'Abrir Gráficos Financeiros', view: 'graficos' }
    };
  }

  // 3. Spraying & Weather Feasibility
  if (q.includes('pulveriz') || q.includes('aplicar') || q.includes('herbicida') || q.includes('veneno') || q.includes('clima') || q.includes('vento') || q.includes('chuva')) {
    const weather = state.weather?.current;
    if (!weather) {
      return {
        query,
        intent: 'WEATHER_CURRENT',
        textResponse: 'Ainda não foi possível obter os dados meteorológicos da propriedade. Verifique as coordenadas cadastradas.',
        actionLink: { label: 'Configurar Localização', view: 'localizacao' }
      };
    }

    const temp = weather.temp ?? 28;
    const umidade = weather.humidity ?? 65;
    const vento = weather.windSpeed ?? 8;
    const chuva = weather.rain ?? 0;

    let recomendacao = '';
    let statusBadge = 'success';

    if (vento > 15) {
      recomendacao = `Inadequado para pulverização: vento de ${vento} km/h causa deriva excessiva (limite ideal: 10 km/h, máximo: 15 km/h).`;
      statusBadge = 'danger';
    } else if (chuva > 0) {
      recomendacao = `Chuva detectada (${chuva} mm): alto risco de lavagem de produto antes da absorção foliar.`;
      statusBadge = 'danger';
    } else if (temp > 32 || umidade < 40) {
      recomendacao = `Atenção: temperatura elevada (${temp}°C) e umidade baixa (${umidade}%). Gotas finas sofrerão evaporação rápida. Use pontas com indução de ar.`;
      statusBadge = 'warning';
    } else {
      recomendacao = `Excelente janela de aplicação: vento moderado (${vento} km/h), umidade favorável (${umidade}%) e temperatura de ${temp}°C.`;
      statusBadge = 'success';
    }

    return {
      query,
      intent: 'WEATHER_SPRAYING',
      textResponse: recomendacao,
      highlights: [
        { label: 'Temperatura', value: `${temp}°C` },
        { label: 'Umidade', value: `${umidade}%` },
        { label: 'Vento', value: `${vento} km/h` },
        { label: 'Status da Janela', value: statusBadge === 'success' ? 'Favorável' : 'Desfavorável/Atenção' }
      ],
      actionLink: { label: 'Ver Previsão Completa', view: 'clima' }
    };
  }

  // 4. Herd & Livestock Breakdown
  if (q.includes('rebanho') || q.includes('gado') || q.includes('bovino') || q.includes('bezerro') || q.includes('vaca') || q.includes('touro') || q.includes('matriz') || q.includes('animal')) {
    const animals = state.herd?.animals || [];
    const ativos = animals.filter(a => a.status === 'Ativo');
    const totalMatrizes = ativos.filter(a => ['vaca', 'matriz', 'novilha'].some(k => normalizarTexto(a.categoria || '').includes(k))).length;
    const totalTouros = ativos.filter(a => ['touro', 'reprodutor', 'garrote', 'boi'].some(k => normalizarTexto(a.categoria || '').includes(k))).length;
    const totalBezerros = ativos.filter(a => ['bezerro', 'bezerra'].some(k => normalizarTexto(a.categoria || '').includes(k))).length;

    return {
      query,
      intent: 'HERD_SUMMARY',
      textResponse: `O rebanho ativo conta com ${ativos.length} cabeça(s) de gado registrada(s), sendo ${totalMatrizes} matrizes/fêmeas, ${totalTouros} machos/touros e ${totalBezerros} bezerros(as).`,
      highlights: [
        { label: 'Total Ativo', value: `${ativos.length} cab.` },
        { label: 'Matrizes', value: String(totalMatrizes) },
        { label: 'Touros/Machos', value: String(totalTouros) },
        { label: 'Bezerros(as)', value: String(totalBezerros) }
      ],
      actionLink: { label: 'Acessar Controle do Rebanho', view: 'rebanho' }
    };
  }

  // 5. Compliance & Statutory Documents
  if (q.includes('documento') || q.includes('car') || q.includes('itr') || q.includes('ccir') || q.includes('gta') || q.includes('venc') || q.includes('licenca')) {
    const docs = state.documents?.records || [];
    const now = new Date();
    const vencidos = docs.filter(d => d.expirationDate && (new Date(d.expirationDate) - now) < 0);
    const vencendo = docs.filter(d => {
      if (!d.expirationDate) return false;
      const diff = Math.ceil((new Date(d.expirationDate) - now) / (1000 * 60 * 60 * 24));
      return diff >= 0 && diff <= 30;
    });

    let texto = `Você possui ${docs.length} documento(s) cadastrado(s). `;
    if (vencidos.length > 0) {
      texto += `Há ${vencidos.length} documento(s) vencido(s) que precisam de renovação urgente!`;
    } else if (vencendo.length > 0) {
      texto += `Fique atento: ${vencendo.length} documento(s) vencem nos próximos 30 dias.`;
    } else {
      texto += `Todos os documentos estão em dia e com prazos regulares.`;
    }

    return {
      query,
      intent: 'DOCUMENTS_STATUS',
      textResponse: texto,
      highlights: [
        { label: 'Total Cadastrado', value: String(docs.length) },
        { label: 'Vencidos', value: String(vencidos.length), badgeClass: vencidos.length ? 'text-danger' : 'text-success' },
        { label: 'Vencendo em 30d', value: String(vencendo.length), badgeClass: vencendo.length ? 'text-warning' : 'text-success' }
      ],
      actionLink: { label: 'Gerenciar Documentos', view: 'documentos' }
    };
  }

  // 6. Priorities & Next Best Actions
  if (q.includes('fazer') || q.includes('prioridade') || q.includes('pendencia') || q.includes('acao') || q.includes('ajuda')) {
    const actions = computeNextBestActions(state);
    const top = actions[0];

    return {
      query,
      intent: 'NEXT_ACTIONS',
      textResponse: top
        ? `Sua principal prioridade agora é: "${top.title}". ${top.description}`
        : 'Suas operações estão equilibradas. Continue lançando as notas fiscais e acompanhando o rebanho.',
      highlights: top ? [
        { label: 'Prioridade', value: top.title },
        { label: 'Impacto', value: top.impact },
        { label: 'Ação Recomendada', value: top.ctaLabel }
      ] : [],
      actionLink: top ? { label: top.ctaLabel, view: top.actionNav } : { label: 'Ir para Dashboard', view: 'dashboard' }
    };
  }

  // Default Fallback
  return {
    query,
    intent: 'GENERAL_HELP',
    textResponse: `Olá! Sou o Copilot Agro do OLHO. Você pode me perguntar sobre despesas por categoria, saldo financeiro, condições de pulverização, status do rebanho ou vencimento de licenças (CAR/ITR/CCIR).`,
    highlights: [
      { label: 'Exemplo 1', value: 'Quanto gastei com pastagens?' },
      { label: 'Exemplo 2', value: 'Posso pulverizar hoje?' },
      { label: 'Exemplo 3', value: 'Qual o total do rebanho?' }
    ],
    actionLink: { label: 'Abrir Dashboard', view: 'dashboard' }
  };
}

/**
 * Initializes Copilot UI interaction in container.
 * @param {string} [containerId='copilot-container']
 */
export function initCopilotUI(containerId = 'copilot-container') {
  if (typeof document === 'undefined') return;
  const container = document.getElementById(containerId);
  if (!container) return;

  // Render initial greeting if empty
  const messagesEl = document.getElementById('copilot-messages');
  if (messagesEl && !messagesEl.children.length) {
    appendCopilotMessage({
      type: 'bot',
      text: 'Olá, Produtor! Sou seu Copilot de Inteligência Rural. Como posso ajudar nas decisões da fazenda hoje?',
      chips: [
        'Janela de Pulverização',
        'Resumo Financeiro',
        'Distribuição do Rebanho',
        'Vencimento de Documentos'
      ]
    });
  }
}

/**
 * Appends a message to the Copilot conversation feed.
 * @param {Object} msg
 */
export function appendCopilotMessage(msg) {
  if (typeof document === 'undefined') return;
  const feed = document.getElementById('copilot-messages');
  if (!feed) return;

  const row = document.createElement('div');
  row.className = `copilot-msg-row msg-${msg.type}`;

  const bubble = document.createElement('div');
  bubble.className = `copilot-bubble bubble-${msg.type}`;

  const textEl = document.createElement('div');
  textEl.className = 'copilot-msg-text';
  textEl.textContent = msg.text;
  bubble.appendChild(textEl);

  if (msg.highlights && msg.highlights.length) {
    const hlGrid = document.createElement('div');
    hlGrid.className = 'copilot-highlights-grid';
    msg.highlights.forEach(h => {
      const item = document.createElement('div');
      item.className = 'copilot-highlight-item';
      item.innerHTML = `<div class="copilot-hl-label">${h.label}</div><div class="copilot-hl-val ${h.badgeClass || ''}">${h.value}</div>`;
      hlGrid.appendChild(item);
    });
    bubble.appendChild(hlGrid);
  }

  if (msg.actionLink) {
    const actBtn = document.createElement('button');
    actBtn.className = 'btn btn-sm btn-primario u-mt-3';
    actBtn.textContent = `➔ ${msg.actionLink.label}`;
    actBtn.addEventListener('click', () => {
      navigate(msg.actionLink.view);
    });
    bubble.appendChild(actBtn);
  }

  if (msg.chips && msg.chips.length) {
    const chipsWrap = document.createElement('div');
    chipsWrap.className = 'copilot-chips-wrap';
    msg.chips.forEach(chipText => {
      const chip = document.createElement('button');
      chip.className = 'copilot-chip';
      chip.textContent = chipText;
      chip.addEventListener('click', () => {
        const input = document.getElementById('copilot-input');
        if (input) {
          input.value = chipText;
          sendCopilotQuery(chipText);
        }
      });
      chipsWrap.appendChild(chip);
    });
    bubble.appendChild(chipsWrap);
  }

  row.appendChild(bubble);
  feed.appendChild(row);
  feed.scrollTop = feed.scrollHeight;
}

/**
 * Handles sending a user query through Copilot.
 * @param {string} text
 */
export function sendCopilotQuery(text) {
  if (!text || !text.trim()) return;
  const query = text.trim();

  // 1. Add User Message
  appendCopilotMessage({
    type: 'user',
    text: query
  });

  const input = document.getElementById('copilot-input');
  if (input) input.value = '';

  // 2. Process Answer
  const response = processCopilotQuery(query);

  setTimeout(() => {
    appendCopilotMessage({
      type: 'bot',
      text: response.textResponse,
      highlights: response.highlights,
      actionLink: response.actionLink
    });
  }, 100);
}
