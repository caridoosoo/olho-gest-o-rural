/**
 * OLHO Next Best Action Prioritization Engine
 * Version: 2.0.0
 * Architecture: Algorithmic Operational Decision Support & Action Dispatcher
 */

import { getState } from '../../core/state.js';
import { navigate } from '../../core/router.js';

/**
 * Computes all candidate operational actions, ranks them by priority score, and returns sorted array.
 * @param {Object} [providedState=null]
 * @returns {Array<Object>}
 */
export function computeNextBestActions(providedState = null) {
  const state = providedState || getState();
  const actions = [];
  const now = new Date();

  // 1. Check for Expired Documents (Score: 95)
  const docs = state.documents?.records || [];
  const expiredDoc = docs.find(d => {
    if (!d.expirationDate) return false;
    return (new Date(d.expirationDate) - now) < 0;
  });

  if (expiredDoc) {
    actions.push({
      id: 'nba-expired-doc',
      score: 95,
      impact: 'ALTO',
      impactClass: 'impact-high',
      icon: '',
      title: `Renovação Urgente: ${expiredDoc.type || 'Documento Rural'}`,
      description: `O documento ${expiredDoc.type || ''} está vencido. A regularização imediata evita impedimentos no Plano Safra e na emissão de GTAs.`,
      ctaLabel: 'Regularizar Agora',
      actionNav: 'documentos',
      category: 'compliance'
    });
  }

  // 2. Check for Documents Expiring Soon (< 30 days) (Score: 80)
  const expiringDoc = docs.find(d => {
    if (!d.expirationDate) return false;
    const diff = Math.ceil((new Date(d.expirationDate) - now) / (1000 * 60 * 60 * 24));
    return diff >= 0 && diff <= 30;
  });

  if (expiringDoc && !expiredDoc) {
    const days = Math.ceil((new Date(expiringDoc.expirationDate) - now) / (1000 * 60 * 60 * 24));
    actions.push({
      id: 'nba-expiring-doc',
      score: 80,
      impact: 'ALTO',
      impactClass: 'impact-high',
      icon: '',
      title: `Protocolar Renovação de ${expiringDoc.type || 'Documento'}`,
      description: `Vencimento em ${days} dia(s). Inicie o processo com seu despachante ou órgão estadual para manter as certidões ativas.`,
      ctaLabel: 'Ver Documentos',
      actionNav: 'documentos',
      category: 'compliance'
    });
  }

  // 3. Favorable Spraying Window Recommendation (Score: 75)
  const weather = state.weather?.current;
  if (weather && weather.windSpeed <= 10 && weather.windSpeed >= 3 && (!weather.rain || weather.rain === 0) && weather.temp <= 30) {
    actions.push({
      id: 'nba-spray-window',
      score: 75,
      impact: 'ALTO',
      impactClass: 'impact-high',
      icon: '',
      title: 'Aproveitar Janela Ótima de Pulverização',
      description: `Condições ideais detectadas: vento de ${weather.windSpeed} km/h e ${weather.temp}°C. Momento propício para aplicação de defensivos e herbicidas em pastagens.`,
      ctaLabel: 'Ver Telemetria Climática',
      actionNav: 'clima',
      category: 'agronomy'
    });
  }

  // 4. Ingest Fiscal Invoices (Score: 60)
  const finance = state.finance?.entries || [];
  if (finance.length < 5) {
    actions.push({
      id: 'nba-upload-invoices',
      score: 60,
      impact: 'MÉDIO',
      impactClass: 'impact-med',
      icon: '',
      title: 'Lançar Notas Fiscais Recentes (XML/PDF)',
      description: 'Envie os arquivos XML da SEFAZ para manter o rateio automático das 27 categorias financeiras atualizado.',
      ctaLabel: 'Lançar NF-e',
      actionNav: 'lancar-nf',
      category: 'finance'
    });
  }

  // 5. Update Herd Registry (Score: 50)
  const herd = state.herd?.animals || [];
  if (herd.length === 0) {
    actions.push({
      id: 'nba-register-herd',
      score: 50,
      impact: 'MÉDIO',
      impactClass: 'impact-med',
      icon: '',
      title: 'Cadastrar Lotes de Bovinos',
      description: 'Registre as matrizes, touros e bezerros para habilitar o cálculo de taxa de lotação (UA/ha) e controle zootécnico.',
      ctaLabel: 'Cadastrar Rebanho',
      actionNav: 'rebanho',
      category: 'herd'
    });
  }

  // 6. Generate Management Reports (Score: 40)
  if (finance.length >= 5) {
    actions.push({
      id: 'nba-generate-report',
      score: 40,
      impact: 'BAIXO',
      impactClass: 'impact-low',
      icon: '',
      title: 'Consolidar Relatório Financeiro do Mês',
      description: 'Exporte o relatório financeiro seguro em CSV (UTF-8 BOM) para envio à contabilidade rural ou fechamento gerencial.',
      ctaLabel: 'Gerar Relatório',
      actionNav: 'relatorios',
      category: 'finance'
    });
  }

  // 7. Configure Geo Coordinates if missing (Score: 30)
  const farm = state.tenant?.currentFarm;
  if (!farm?.latitude || !farm?.longitude) {
    actions.push({
      id: 'nba-setup-coords',
      score: 30,
      impact: 'BAIXO',
      impactClass: 'impact-low',
      icon: '',
      title: 'Configurar Georreferenciamento da Sede',
      description: 'Adicione latitude e longitude da fazenda para obter previsão meteorológica hiperlocal e mapeamento espacial.',
      ctaLabel: 'Configurar Localização',
      actionNav: 'localizacao',
      category: 'setup'
    });
  }

  return actions.sort((a, b) => b.score - a.score);
}

/**
 * Returns the single top-priority recommended action.
 * @param {Object} [providedState=null]
 * @returns {Object|null}
 */
export function getPrimaryNextAction(providedState = null) {
  const actions = computeNextBestActions(providedState);
  return actions.length > 0 ? actions[0] : null;
}

/**
 * Renders the Next Best Action widget into target container.
 * @param {string} [containerId='next-best-action']
 */
export function renderNextBestAction(containerId = 'next-best-action') {
  if (typeof document === 'undefined') return;
  const container = document.getElementById(containerId);
  if (!container) return;

  const topAction = getPrimaryNextAction();

  container.textContent = '';
  if (!topAction) {
    container.classList.add('u-hidden');
    return;
  }

  container.classList.remove('u-hidden');

  const card = document.createElement('div');
  card.className = 'nba-card';

  const badgeRow = document.createElement('div');
  badgeRow.className = 'nba-badge-row';

  const label = document.createElement('span');
  label.className = 'nba-label';
  label.innerHTML = '<strong>Próxima Melhor Ação (Next Best Action)</strong>';

  const impactBadge = document.createElement('span');
  impactBadge.className = `badge badge-${topAction.impactClass}`;
  impactBadge.textContent = `Impacto ${topAction.impact}`;

  badgeRow.appendChild(label);
  badgeRow.appendChild(impactBadge);
  card.appendChild(badgeRow);

  const mainRow = document.createElement('div');
  mainRow.className = 'nba-main-row';

  const iconEl = document.createElement('div');
  iconEl.className = 'nba-icon';
  iconEl.textContent = topAction.icon;

  const contentEl = document.createElement('div');
  contentEl.className = 'nba-content';

  const titleEl = document.createElement('h4');
  titleEl.className = 'nba-title';
  titleEl.textContent = topAction.title;

  const descEl = document.createElement('p');
  descEl.className = 'nba-desc';
  descEl.textContent = topAction.description;

  contentEl.appendChild(titleEl);
  contentEl.appendChild(descEl);

  const btnEl = document.createElement('button');
  btnEl.className = 'btn btn-primario btn-nba-action';
  btnEl.textContent = topAction.ctaLabel;
  btnEl.setAttribute('data-nav', topAction.actionNav);
  btnEl.addEventListener('click', () => {
    navigate(topAction.actionNav);
  });

  mainRow.appendChild(iconEl);
  mainRow.appendChild(contentEl);
  mainRow.appendChild(btnEl);
  card.appendChild(mainRow);

  container.appendChild(card);
}
