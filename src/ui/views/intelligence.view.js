/**
 * OLHO Intelligence & Copilot View Controller
 * Version: 2.0.0
 * Architecture: Agro Decision Support Hub & Interactive Copilot Terminal
 */

import { initCopilotUI, sendCopilotQuery } from '../components/copilot.js';
import { registerAction, registerSubmit } from '../../core/events.js';
import { getState } from '../../core/state.js';
import { formatarMoeda } from '../../utils/formatters.js';

/**
 * Initializes and renders the Intelligence view.
 */
export function renderIntelligenceView() {
  initCopilotUI('copilot-container');
  renderQuickIntelligenceCards();
}

/**
 * Renders quick summary metric cards in the intelligence screen.
 */
export function renderQuickIntelligenceCards() {
  if (typeof document === 'undefined') return;
  const state = getState();

  const weather = state.weather?.current;
  const intelClima = document.getElementById('intel-card-clima');
  if (intelClima && weather) {
    intelClima.textContent = `${weather.temp || '--'}°C · Vento ${weather.windSpeed || '--'} km/h`;
  }

  const finance = state.finance?.entries || [];
  const totalDesp = finance.filter(e => e.tipo !== 'receita').reduce((s, e) => s + (e.valor || 0), 0);
  const intelFin = document.getElementById('intel-card-fin');
  if (intelFin) {
    intelFin.textContent = formatarMoeda(totalDesp);
  }

  const herdCount = state.herd?.metrics?.totalActive || state.herd?.animals?.length || 0;
  const intelHerd = document.getElementById('intel-card-herd');
  if (intelHerd) {
    intelHerd.textContent = `${herdCount} cabeças`;
  }
}

/**
 * Registers events for intelligence view.
 */
export function initIntelligenceView() {
  registerSubmit('form-copilot', (e) => {
    const input = document.getElementById('copilot-input');
    if (input && input.value) {
      sendCopilotQuery(input.value);
    }
  });

  registerAction('send-copilot-query', () => {
    const input = document.getElementById('copilot-input');
    if (input && input.value) {
      sendCopilotQuery(input.value);
    }
  });
}
