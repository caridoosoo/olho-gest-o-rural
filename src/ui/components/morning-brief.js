/**
 * OLHO Morning Brief Executive Summary Component
 * Version: 2.0.0
 * Architecture: Executive Daily Synthesis & Strategic Morning Briefing
 */

import { getState } from '../../core/state.js';
import { formatarMoeda, formatarDataExtenso } from '../../utils/formatters.js';
import { navigate } from '../../core/router.js';

/**
 * Returns dynamic greeting based on current local hour.
 * @param {number} [hour]
 * @returns {string}
 */
export function getSaudacaoPeriodo(hour) {
  const h = typeof hour === 'number' ? hour : new Date().getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/**
 * Synthesizes the daily brief data payload from state.
 * @param {Object} [providedState=null]
 * @returns {Object}
 */
export function generateMorningBrief(providedState = null) {
  const state = providedState || getState();
  const profile = state.auth?.profile;
  const firstName = profile?.full_name ? profile.full_name.split(' ')[0] : 'Produtor';
  const farmName = state.tenant?.currentFarm?.name || 'Sua Propriedade';

  const saudacao = `${getSaudacaoPeriodo()}, ${firstName}!`;
  const dataExtenso = formatarDataExtenso(new Date());

  // Weather Synthesis
  const weather = state.weather?.current;
  let climaTexto = 'Condições climáticas estáveis.';
  let pulverizacaoStatus = 'favoravel'; // favoravel | atencao | desfavoravel
  let pulverizacaoTexto = 'Janela propícia para aplicação de defensivos';

  if (weather) {
    const temp = weather.temp ?? 28;
    const umidade = weather.humidity ?? 65;
    const vento = weather.windSpeed ?? 8;
    const chuva = weather.rain ?? 0;

    if (chuva > 0 || vento > 15 || temp > 34) {
      pulverizacaoStatus = 'desfavoravel';
      pulverizacaoTexto = vento > 15
        ? `Vento forte (${vento} km/h) desfavorável para pulverização`
        : (chuva > 0 ? `Chuva registrada (${chuva} mm) — evite aplicações` : `Calor excessivo (${temp}°C)`);
    } else if (vento > 10 || umidade < 40 || temp > 30) {
      pulverizacaoStatus = 'atencao';
      pulverizacaoTexto = 'Condições marginais: utilize pontas anti-deriva';
    } else {
      pulverizacaoStatus = 'favoravel';
      pulverizacaoTexto = 'Excelente janela climática para pulverização';
    }

    climaTexto = `${temp}°C em ${farmName} · Umidade ${umidade}% · Vento ${vento} km/h`;
  }

  // Financial Synthesis
  const finance = state.herd ? state.finance?.entries || [] : [];
  const despesas = finance.filter(e => e.tipo !== 'receita').reduce((s, e) => s + (e.valor || 0), 0);
  const receitas = finance.filter(e => e.tipo === 'receita').reduce((s, e) => s + (e.valor || 0), 0);
  const saldo = receitas - despesas;

  // Herd & Compliance
  const totalAnimais = state.herd?.metrics?.totalActive || state.herd?.animals?.length || 0;
  const docs = state.documents?.records || [];
  const now = new Date();
  const docsPendentes = docs.filter(d => {
    if (!d.expirationDate) return false;
    const diffDays = Math.ceil((new Date(d.expirationDate) - now) / (1000 * 60 * 60 * 24));
    return diffDays <= 30;
  }).length;

  let resumoOperacional = 'Tudo em ordem nas operações rurais.';
  if (docsPendentes > 0) {
    resumoOperacional = `Atenção: ${docsPendentes} documento(s) com vencimento próximo.`;
  } else if (despesas === 0 && totalAnimais === 0) {
    resumoOperacional = 'Inicie o dia registrando as últimas notas fiscais e movimentações do rebanho.';
  }

  return {
    saudacao,
    firstName,
    farmName,
    dataExtenso,
    climaTexto,
    pulverizacaoStatus,
    pulverizacaoTexto,
    totalDespesas: despesas,
    totalReceitas: receitas,
    saldoLiquido: saldo,
    totalAnimais,
    docsPendentes,
    resumoOperacional
  };
}

/**
 * Renders the Morning Brief card into target container.
 * @param {string} [containerId='morning-brief']
 */
export function renderMorningBrief(containerId = 'morning-brief') {
  if (typeof document === 'undefined') return;
  const container = document.getElementById(containerId);
  if (!container) return;

  const brief = generateMorningBrief();

  container.textContent = '';

  const card = document.createElement('div');
  card.className = 'morning-brief-card';

  const header = document.createElement('div');
  header.className = 'morning-brief-header';

  const greetingWrap = document.createElement('div');
  greetingWrap.className = 'morning-brief-greeting-wrap';

  const greeting = document.createElement('h2');
  greeting.className = 'morning-brief-greeting';
  greeting.textContent = brief.saudacao;

  const dateSub = document.createElement('div');
  dateSub.className = 'morning-brief-date';
  dateSub.textContent = `${brief.dataExtenso} · ${brief.farmName}`;

  greetingWrap.appendChild(greeting);
  greetingWrap.appendChild(dateSub);

  const agroBadge = document.createElement('div');
  agroBadge.className = `morning-brief-badge badge-${brief.pulverizacaoStatus}`;
  agroBadge.innerHTML = `<span class="badge-dot">●</span> ${brief.pulverizacaoTexto}`;

  header.appendChild(greetingWrap);
  header.appendChild(agroBadge);
  card.appendChild(header);

  // Key Highlights Bar
  const statsBar = document.createElement('div');
  statsBar.className = 'morning-brief-stats';

  const statClima = document.createElement('div');
  statClima.className = 'brief-stat-item';
  statClima.innerHTML = `<span class="brief-stat-icon"></span><div class="brief-stat-content"><div class="brief-stat-label">Clima & Campo</div><div class="brief-stat-val">${brief.climaTexto}</div></div>`;

  const statFin = document.createElement('div');
  statFin.className = 'brief-stat-item';
  const saldoClass = brief.saldoLiquido >= 0 ? 'text-success' : 'text-danger';
  statFin.innerHTML = `<span class="brief-stat-icon"></span><div class="brief-stat-content"><div class="brief-stat-label">Saldo do Período</div><div class="brief-stat-val ${saldoClass}">${formatarMoeda(brief.saldoLiquido)}</div></div>`;

  const statOp = document.createElement('div');
  statOp.className = 'brief-stat-item';
  statOp.innerHTML = `<span class="brief-stat-icon"></span><div class="brief-stat-content"><div class="brief-stat-label">Status Operacional</div><div class="brief-stat-val">${brief.resumoOperacional}</div></div>`;

  statsBar.appendChild(statClima);
  statsBar.appendChild(statFin);
  statsBar.appendChild(statOp);
  card.appendChild(statsBar);

  container.appendChild(card);
}
