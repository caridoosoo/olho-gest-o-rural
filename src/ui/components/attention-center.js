/**
 * OLHO Attention Center Component
 * Version: 2.0.0
 * Architecture: Real-time Operational Risk & Compliance Alert Hub
 */

import { getState } from '../../core/state.js';
import { navigate } from '../../core/router.js';
import { registerAction } from '../../core/events.js';

let dismissedAlertIds = new Set();

/**
 * Computes all operational, statutory, and climatic attention alerts for the current farm.
 * @param {Object} [providedState=null]
 * @returns {Array<Object>}
 */
export function computeAttentionAlerts(providedState = null) {
  const state = providedState || getState();
  const alerts = [];
  const now = new Date();

  // 1. Compliance Documents Evaluation
  const docs = state.documents?.records || [];
  docs.forEach(doc => {
    if (!doc.expirationDate) return;
    const expDate = new Date(doc.expirationDate);
    const diffMs = expDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      alerts.push({
        id: `doc-expired-${doc.id || doc.type}`,
        severity: 'critico',
        icon: '',
        title: `Documento Vencido: ${doc.type || 'Documento Rural'}`,
        description: `Venceu há ${Math.abs(diffDays)} dia(s). Regularize imediatamente para evitar bloqueios de crédito rural e multas fiscais.`,
        actionLabel: 'Regularizar',
        actionNav: 'documentos',
        category: 'compliance',
        days: diffDays
      });
    } else if (diffDays <= 30) {
      alerts.push({
        id: `doc-expiring-${doc.id || doc.type}`,
        severity: 'aviso',
        icon: '',
        title: `Vencimento Próximo: ${doc.type || 'Documento Rural'}`,
        description: `Vence em ${diffDays} dia(s) (${doc.expirationDate}). Inicie o processo de renovação junto ao órgão competente.`,
        actionLabel: 'Ver Documento',
        actionNav: 'documentos',
        category: 'compliance',
        days: diffDays
      });
    }
  });

  // 2. Weather & Spraying Safety Alerts
  const weather = state.weather?.current;
  if (weather) {
    if (weather.windSpeed > 15) {
      alerts.push({
        id: 'weather-wind-high',
        severity: 'aviso',
        icon: '',
        title: 'Vento Excessivo para Pulverização',
        description: `Vento atual de ${weather.windSpeed} km/h ultrapassa o limite seguro de 15 km/h. Risco severo de deriva de defensivos.`,
        actionLabel: 'Consultar Clima',
        actionNav: 'clima',
        category: 'weather'
      });
    }

    if (weather.rain && weather.rain > 0.5) {
      alerts.push({
        id: 'weather-rain-risk',
        severity: 'aviso',
        icon: '',
        title: 'Chuva Registrada na Região',
        description: `Precipitação de ${weather.rain} mm detectada. Evite aplicações foliares e transporte pesado em estradas de terra.`,
        actionLabel: 'Ver Radar',
        actionNav: 'clima',
        category: 'weather'
      });
    }

    if (weather.temp > 34) {
      alerts.push({
        id: 'weather-heat-stress',
        severity: 'aviso',
        icon: '',
        title: 'Alerta de Estresse Térmico Bovino',
        description: `Temperatura de ${weather.temp}°C. Assegure sombreamento nos piquetes e água fresca à vontade para evitar queda de ganho de peso.`,
        actionLabel: 'Ver Rebanho',
        actionNav: 'rebanho',
        category: 'weather'
      });
    }
  }

  // 3. Financial Cash Flow & Accounting Alerts
  const finance = state.finance?.entries || [];
  if (finance.length > 0) {
    const totalDespesas = finance.filter(e => e.tipo !== 'receita').reduce((s, e) => s + (e.valor || 0), 0);
    const totalReceitas = finance.filter(e => e.tipo === 'receita').reduce((s, e) => s + (e.valor || 0), 0);
    const saldo = totalReceitas - totalDespesas;

    if (saldo < 0 && Math.abs(saldo) > 50000) {
      alerts.push({
        id: 'fin-negative-balance',
        severity: 'aviso',
        icon: '',
        title: 'Saldo Operacional em Atenção',
        description: `Despesas superam receitas em R$ ${Math.abs(saldo).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} no período.`,
        actionLabel: 'Ver Gráficos',
        actionNav: 'graficos',
        category: 'finance'
      });
    }
  }

  // 4. Herd Registry Completeness Alert
  const herd = state.herd?.animals || [];
  if (!herd.length && finance.length > 0) {
    alerts.push({
      id: 'herd-empty-prompt',
      severity: 'info',
      icon: '',
      title: 'Inventário de Rebanho Pendente',
      description: 'Cadastre seus lotes de animais para habilitar o rastreamento zootécnico e taxa de lotação por hectare.',
      actionLabel: 'Cadastrar Animal',
      actionNav: 'rebanho',
      category: 'herd'
    });
  }

  // Filter out dismissed alerts and sort by severity (critico -> aviso -> info)
  const severityWeight = { critico: 3, aviso: 2, info: 1 };
  return alerts
    .filter(a => !dismissedAlertIds.has(a.id))
    .sort((a, b) => (severityWeight[b.severity] || 0) - (severityWeight[a.severity] || 0));
}

/**
 * Dismisses an alert by ID.
 * @param {string} alertId
 */
export function dismissAlert(alertId) {
  dismissedAlertIds.add(alertId);
  renderAttentionCenter();
}

/**
 * Clears all dismissed alerts.
 */
export function resetDismissedAlerts() {
  dismissedAlertIds.clear();
}

/**
 * Renders the Attention Center widget into the target container.
 * @param {string} [containerId='attention-center']
 */
export function renderAttentionCenter(containerId = 'attention-center') {
  if (typeof document === 'undefined') return;
  const container = document.getElementById(containerId);
  if (!container) return;

  container.textContent = '';
  const alerts = computeAttentionAlerts();

  if (!alerts.length) {
    container.classList.add('u-hidden');
    return;
  }

  container.classList.remove('u-hidden');

  const wrapper = document.createElement('div');
  wrapper.className = 'attention-center-card';

  const header = document.createElement('div');
  header.className = 'attention-header';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'attention-title-wrap';

  const icon = document.createElement('span');
  icon.className = 'attention-badge-icon';
  icon.textContent = '!';

  const title = document.createElement('h3');
  title.className = 'attention-title';
  title.textContent = 'Central de Atenção Operacional';

  const countBadge = document.createElement('span');
  countBadge.className = 'badge badge-alerta';
  countBadge.textContent = `${alerts.length} ${alerts.length === 1 ? 'pendência' : 'pendências'}`;

  titleWrap.appendChild(icon);
  titleWrap.appendChild(title);
  titleWrap.appendChild(countBadge);
  header.appendChild(titleWrap);
  wrapper.appendChild(header);

  const list = document.createElement('div');
  list.className = 'attention-list';

  alerts.slice(0, 4).forEach(alert => {
    const item = document.createElement('div');
    item.className = `attention-item attention-${alert.severity}`;
    item.setAttribute('data-alert-id', alert.id);

    const itemIcon = document.createElement('div');
    itemIcon.className = 'attention-item-icon';
    itemIcon.textContent = alert.icon;

    const itemContent = document.createElement('div');
    itemContent.className = 'attention-item-content';

    const itemTitle = document.createElement('div');
    itemTitle.className = 'attention-item-title';
    itemTitle.textContent = alert.title;

    const itemDesc = document.createElement('div');
    itemDesc.className = 'attention-item-desc';
    itemDesc.textContent = alert.description;

    itemContent.appendChild(itemTitle);
    itemContent.appendChild(itemDesc);

    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'attention-item-actions';

    if (alert.actionNav) {
      const actionBtn = document.createElement('button');
      actionBtn.className = 'btn btn-sm btn-outline-action';
      actionBtn.textContent = alert.actionLabel || 'Acessar';
      actionBtn.setAttribute('data-nav', alert.actionNav);
      actionBtn.addEventListener('click', () => {
        navigate(alert.actionNav);
      });
      actionsWrap.appendChild(actionBtn);
    }

    const dismissBtn = document.createElement('button');
    dismissBtn.className = 'btn-dismiss-alert';
    dismissBtn.setAttribute('title', 'Dispensar alerta');
    dismissBtn.setAttribute('aria-label', 'Dispensar alerta');
    dismissBtn.textContent = '✕';
    dismissBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissAlert(alert.id);
    });
    actionsWrap.appendChild(dismissBtn);

    item.appendChild(itemIcon);
    item.appendChild(itemContent);
    item.appendChild(actionsWrap);
    list.appendChild(item);
  });

  wrapper.appendChild(list);
  container.appendChild(wrapper);
}

/**
 * Initializes attention center event handlers.
 */
export function initAttentionCenter() {
  registerAction('dismiss-alert', (e, target) => {
    const alertId = target.dataset.alertId;
    if (alertId) dismissAlert(alertId);
  });
}
