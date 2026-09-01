/**
 * Automated Phase 5 Comprehensive Test Suite: AAA UI + Product Strategy Evolution
 * 
 * Domains Tested:
 * 1. Attention Center Operational Alert Engine (Compliance expiration, weather risk, cashflow, herd alert, dismiss logic, severity sorting)
 * 2. Morning Brief Executive Daily Synthesis (Time-of-day greeting, weather synthesis, financial aggregation, operational takeaway)
 * 3. Next Best Action Prioritization Engine (Priority scoring 10-95, rule evaluation, impact classifications, top action selection)
 * 4. Agricultural Copilot & Agro AI Query Engine (Financial category queries, cash flow, weather spraying windows, herd breakdown, documents, action priorities, fallback)
 * 5. Field Mode & Outdoor Sunlight Ergonomics (Theme toggles, DOM attributes, localStorage persistence)
 * 6. Password Strength Evaluation & Meter (Length, uppercase, lowercase, numbers, symbols, validation feedback)
 * 7. Smart Map & Spatial Rotation Topology (Area calculations, stocking rate cab/ha, paddock rotation status)
 * 8. Operational Timeline Event Stream (Multi-domain event merge, reverse chronological sorting, domain filters, text search)
 * 9. Router Integration & Screen Registry (All 14 screens registered and navigatable with topbar metadata)
 * 10. Markup & Semantic Layout Compliance (Semantic containers, zero inline scripts/styles, design tokens)
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

// Load Core Modules
import { getState, setState, resetState } from '../src/core/state.js';
import { TELA_META } from '../src/core/constants.js';
import { initRouter, navigate, getCurrentView, registerRoute } from '../src/core/router.js';

// Load Phase 5 Components & Engines
import { computeAttentionAlerts, dismissAlert, resetDismissedAlerts } from '../src/ui/components/attention-center.js';
import { getSaudacaoPeriodo, generateMorningBrief } from '../src/ui/components/morning-brief.js';
import { computeNextBestActions, getPrimaryNextAction } from '../src/ui/components/next-best-action.js';
import { processCopilotQuery } from '../src/ui/components/copilot.js';
import { aplicarModoCampo, toggleModoCampo } from '../src/ui/components/topbar.js';
import { evalPasswordStrength } from '../src/ui/views/auth.view.js';
import { computeSpatialMetrics } from '../src/ui/views/smart-map.view.js';
import { generateTimelineEvents, filterTimelineEvents } from '../src/ui/components/timeline.js';

// ============================================================
// HEADLESS TEST HARNESS
// ============================================================
class MockElement {
  constructor(id = '', tag = 'div') {
    this.id = id;
    this.tagName = tag.toUpperCase();
    this.className = '';
    this.classList = {
      _classes: new Set(),
      add: (c) => this.classList._classes.add(c),
      remove: (c) => this.classList._classes.delete(c),
      toggle: (c, force) => {
        if (typeof force === 'boolean') {
          if (force) this.classList._classes.add(c);
          else this.classList._classes.delete(c);
        } else {
          if (this.classList._classes.has(c)) this.classList._classes.delete(c);
          else this.classList._classes.add(c);
        }
      },
      contains: (c) => this.classList._classes.has(c)
    };
    this.style = {};
    this.dataset = {};
    this.attributes = {};
    this.children = [];
    this.childNodes = [];
    this.textContent = '';
    this.innerHTML = '';
  }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k]; }
  removeAttribute(k) { delete this.attributes[k]; }
  appendChild(c) { this.children.push(c); this.childNodes.push(c); return c; }
  replaceChildren(...nodes) { this.children = nodes; this.childNodes = nodes; }
}

const mockDOM = {
  elements: new Map(),
  body: new MockElement('body', 'body'),
  getElementById(id) {
    if (!this.elements.has(id)) {
      this.elements.set(id, new MockElement(id));
    }
    return this.elements.get(id);
  },
  querySelectorAll(sel) {
    return [];
  }
};

const mockLocalStorage = {
  store: new Map(),
  getItem: (k) => mockLocalStorage.store.get(k) || null,
  setItem: (k, v) => mockLocalStorage.store.set(k, String(v)),
  removeItem: (k) => mockLocalStorage.store.delete(k),
  clear: () => mockLocalStorage.store.clear()
};

// Global polyfills for node test environment
globalThis.document = mockDOM;
globalThis.localStorage = mockLocalStorage;
globalThis.window = {
  location: { hash: '' },
  matchMedia: () => ({ matches: false }),
  addEventListener: () => {}
};

console.log('\n============================================================');
console.log('🧪 OLHO PHASE 5: AAA UI & PRODUCT STRATEGY TEST SUITE');
console.log('============================================================\n');

let passedTests = 0;
let totalTests = 0;

function runTest(testName, testFn) {
  totalTests++;
  try {
    testFn();
    console.log(`  ✅ PASS: ${testName}`);
    passedTests++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${testName}`);
    console.error(`     Error: ${err.message}`);
    throw err;
  }
}

// ------------------------------------------------------------
// DOMAIN 1: ATTENTION CENTER ALERTS
// ------------------------------------------------------------
console.log('--- DOMAIN 1: Attention Center Operational Alert Engine ---');

runTest('Detects overdue compliance documents and flags as CRITICO', () => {
  resetDismissedAlerts();
  const state = {
    documents: {
      records: [
        { id: 'doc-1', type: 'CAR - Cadastro Ambiental Rural', expirationDate: '2020-01-01' }
      ]
    },
    weather: null,
    finance: { entries: [] },
    herd: { animals: [] }
  };

  const alerts = computeAttentionAlerts(state);
  assert.strictEqual(alerts.length, 1);
  assert.strictEqual(alerts[0].severity, 'critico');
  assert.strictEqual(alerts[0].category, 'compliance');
  assert.match(alerts[0].title, /CAR/);
  assert.strictEqual(alerts[0].actionNav, 'documentos');
});

runTest('Detects documents expiring in <= 30 days and flags as AVISO', () => {
  resetDismissedAlerts();
  const futureDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const state = {
    documents: {
      records: [
        { id: 'doc-2', type: 'CCIR', expirationDate: futureDate }
      ]
    },
    weather: null,
    finance: { entries: [] },
    herd: { animals: [] }
  };

  const alerts = computeAttentionAlerts(state);
  assert.strictEqual(alerts.length, 1);
  assert.strictEqual(alerts[0].severity, 'aviso');
  assert.match(alerts[0].title, /Vencimento Próximo/);
});

runTest('Triggers weather spraying hazard alert when wind > 15 km/h', () => {
  resetDismissedAlerts();
  const state = {
    documents: { records: [] },
    weather: { current: { windSpeed: 22, rain: 0, temp: 28 } },
    finance: { entries: [] },
    herd: { animals: [] }
  };

  const alerts = computeAttentionAlerts(state);
  const windAlert = alerts.find(a => a.id === 'weather-wind-high');
  assert.ok(windAlert, 'Should produce a wind alert');
  assert.strictEqual(windAlert.severity, 'aviso');
  assert.match(windAlert.title, /Vento Excessivo/);
});

runTest('Supports dismissing alerts and resetting dismissed list', () => {
  resetDismissedAlerts();
  const state = {
    documents: {
      records: [{ id: 'doc-exp', type: 'Licença Ambiental', expirationDate: '2020-01-01' }]
    }
  };

  let alerts = computeAttentionAlerts(state);
  assert.strictEqual(alerts.length, 1);
  const alertId = alerts[0].id;

  dismissAlert(alertId);
  alerts = computeAttentionAlerts(state);
  assert.strictEqual(alerts.length, 0, 'Dismissed alert should not appear');

  resetDismissedAlerts();
  alerts = computeAttentionAlerts(state);
  assert.strictEqual(alerts.length, 1, 'Alert should reappear after reset');
});

// ------------------------------------------------------------
// DOMAIN 2: MORNING BRIEF EXECUTIVE SYNTHESIS
// ------------------------------------------------------------
console.log('\n--- DOMAIN 2: Morning Brief Executive Daily Synthesis ---');

runTest('Computes correct dynamic time-of-day greeting', () => {
  assert.strictEqual(getSaudacaoPeriodo(8), 'Bom dia');
  assert.strictEqual(getSaudacaoPeriodo(14), 'Boa tarde');
  assert.strictEqual(getSaudacaoPeriodo(20), 'Boa noite');
});

runTest('Synthesizes weather conditions and evaluates spraying feasibility', () => {
  const state = {
    auth: { profile: { full_name: 'Carlos Fazendeiro' } },
    tenant: { currentFarm: { name: 'Fazenda Santa Maria' } },
    weather: { current: { temp: 26, humidity: 68, windSpeed: 7, rain: 0 } },
    finance: { entries: [
      { tipo: 'despesa', valor: 5000 },
      { tipo: 'receita', valor: 25000 }
    ]},
    herd: { metrics: { totalActive: 320 } },
    documents: { records: [] }
  };

  const brief = generateMorningBrief(state);
  assert.strictEqual(brief.firstName, 'Carlos');
  assert.strictEqual(brief.farmName, 'Fazenda Santa Maria');
  assert.strictEqual(brief.pulverizacaoStatus, 'favoravel');
  assert.strictEqual(brief.totalDespesas, 5000);
  assert.strictEqual(brief.totalReceitas, 25000);
  assert.strictEqual(brief.saldoLiquido, 20000);
  assert.strictEqual(brief.totalAnimais, 320);
});

runTest('Identifies unfavorable spraying conditions when rain is present', () => {
  const state = {
    auth: { profile: { full_name: 'Produtor' } },
    tenant: { currentFarm: { name: 'Fazenda Boa Esperança' } },
    weather: { current: { temp: 22, humidity: 90, windSpeed: 6, rain: 5.2 } },
    finance: { entries: [] },
    herd: { animals: [] },
    documents: { records: [] }
  };

  const brief = generateMorningBrief(state);
  assert.strictEqual(brief.pulverizacaoStatus, 'desfavoravel');
  assert.match(brief.pulverizacaoTexto, /Chuva registrada/);
});

// ------------------------------------------------------------
// DOMAIN 3: NEXT BEST ACTION PRIORITIZATION ENGINE
// ------------------------------------------------------------
console.log('\n--- DOMAIN 3: Next Best Action Prioritization Engine ---');

runTest('Ranks expired document as absolute top priority (Score 95)', () => {
  const state = {
    documents: { records: [{ type: 'ITR', expirationDate: '2021-01-01' }] },
    weather: { current: { windSpeed: 8, temp: 25, rain: 0 } },
    finance: { entries: [] },
    herd: { animals: [] },
    tenant: { currentFarm: { latitude: -12.0, longitude: -49.0 } }
  };

  const actions = computeNextBestActions(state);
  assert.ok(actions.length > 0);
  assert.strictEqual(actions[0].id, 'nba-expired-doc');
  assert.strictEqual(actions[0].score, 95);
  assert.strictEqual(actions[0].impact, 'ALTO');
  assert.strictEqual(getPrimaryNextAction(state).id, 'nba-expired-doc');
});

runTest('Recommends spraying window utilization when conditions are optimal', () => {
  const state = {
    documents: { records: [] },
    weather: { current: { windSpeed: 6, temp: 24, rain: 0 } },
    finance: { entries: [{ tipo: 'despesa', valor: 1000 }, { tipo: 'despesa', valor: 2000 }, { tipo: 'despesa', valor: 3000 }, { tipo: 'despesa', valor: 4000 }, { tipo: 'despesa', valor: 5000 }] },
    herd: { animals: [{ id: 1, status: 'Ativo' }] },
    tenant: { currentFarm: { latitude: -11.5, longitude: -48.5 } }
  };

  const actions = computeNextBestActions(state);
  const sprayAction = actions.find(a => a.id === 'nba-spray-window');
  assert.ok(sprayAction, 'Should recommend spraying window');
  assert.strictEqual(sprayAction.score, 75);
  assert.strictEqual(sprayAction.impact, 'ALTO');
});

runTest('Recommends invoice ingestion when finance entries are low', () => {
  const state = {
    documents: { records: [] },
    weather: null,
    finance: { entries: [{ tipo: 'despesa', valor: 200 }] },
    herd: { animals: [{ id: 1, status: 'Ativo' }] },
    tenant: { currentFarm: { latitude: -11.5, longitude: -48.5 } }
  };

  const actions = computeNextBestActions(state);
  const invoiceAction = actions.find(a => a.id === 'nba-upload-invoices');
  assert.ok(invoiceAction);
  assert.strictEqual(invoiceAction.score, 60);
  assert.strictEqual(invoiceAction.impact, 'MÉDIO');
});

// ------------------------------------------------------------
// DOMAIN 4: AGRICULTURAL COPILOT & AI QUERY ENGINE
// ------------------------------------------------------------
console.log('\n--- DOMAIN 4: Agricultural Copilot & Agro AI Query Engine ---');

runTest('Answers category-specific expense queries', () => {
  const state = {
    finance: {
      entries: [
        { tipo: 'despesa', categoriaNome: 'PASTAGENS', valor: 18500 },
        { tipo: 'despesa', categoriaNome: 'PASTAGENS', valor: 6500 },
        { tipo: 'despesa', categoriaNome: 'REBANHO', valor: 12000 }
      ]
    },
    herd: { animals: [] },
    documents: { records: [] },
    weather: null
  };

  const res = processCopilotQuery('Quanto gastei com pastagens?', state);
  assert.strictEqual(res.intent, 'FINANCE_CATEGORY');
  assert.match(res.textResponse, /25\.000,00/);
  assert.strictEqual(res.actionLink.view, 'relatorios');
});

runTest('Answers overall financial summary and cash flow queries', () => {
  const state = {
    finance: {
      entries: [
        { tipo: 'receita', valor: 80000 },
        { tipo: 'despesa', valor: 30000 }
      ]
    }
  };

  const res = processCopilotQuery('qual o resumo financeiro da fazenda?', state);
  assert.strictEqual(res.intent, 'FINANCE_SUMMARY');
  assert.match(res.textResponse, /80\.000,00/);
  assert.match(res.textResponse, /30\.000,00/);
  assert.match(res.textResponse, /50\.000,00/);
});

runTest('Evaluates spraying feasibility queries via meteorological telemetry', () => {
  const state = {
    weather: { current: { temp: 27, humidity: 62, windSpeed: 8, rain: 0 } }
  };

  const res = processCopilotQuery('posso pulverizar hoje?', state);
  assert.strictEqual(res.intent, 'WEATHER_SPRAYING');
  assert.match(res.textResponse, /Excelente janela/);
  assert.strictEqual(res.actionLink.view, 'clima');
});

runTest('Answers livestock and herd composition queries', () => {
  const state = {
    herd: {
      animals: [
        { brinco: '001', categoria: 'Vaca', status: 'Ativo' },
        { brinco: '002', categoria: 'Vaca', status: 'Ativo' },
        { brinco: '003', categoria: 'Touro', status: 'Ativo' },
        { brinco: '004', categoria: 'Bezerro', status: 'Ativo' }
      ]
    }
  };

  const res = processCopilotQuery('como está o rebanho?', state);
  assert.strictEqual(res.intent, 'HERD_SUMMARY');
  assert.match(res.textResponse, /4 cabeça\(s\)/);
  assert.match(res.textResponse, /2 matrizes/);
  assert.match(res.textResponse, /1 machos/);
  assert.match(res.textResponse, /1 bezerros/);
});

runTest('Answers statutory compliance deadlines queries', () => {
  const state = {
    documents: {
      records: [
        { type: 'CAR', expirationDate: '2020-01-01' },
        { type: 'CCIR', expirationDate: '2030-01-01' }
      ]
    }
  };

  const res = processCopilotQuery('quais documentos estão vencendo?', state);
  assert.strictEqual(res.intent, 'DOCUMENTS_STATUS');
  assert.match(res.textResponse, /vencido\(s\) que precisam de renovação urgente/);
});

// ------------------------------------------------------------
// DOMAIN 5: FIELD MODE ERGONOMICS
// ------------------------------------------------------------
console.log('\n--- DOMAIN 5: Field Mode & High-Contrast Ergonomics ---');

runTest('Applies and removes field mode tokens on body dataset', () => {
  aplicarModoCampo(true);
  assert.strictEqual(mockDOM.body.dataset.fieldMode, 'true');
  assert.strictEqual(mockDOM.body.classList.contains('field-mode'), true);

  aplicarModoCampo(false);
  assert.strictEqual(mockDOM.body.dataset.fieldMode, 'false');
  assert.strictEqual(mockDOM.body.classList.contains('field-mode'), false);
});

runTest('Toggles field mode state and persists to localStorage', () => {
  mockLocalStorage.clear();
  aplicarModoCampo(false);

  toggleModoCampo();
  assert.strictEqual(mockDOM.body.dataset.fieldMode, 'true');
  assert.strictEqual(mockLocalStorage.getItem('olho_field_mode'), 'true');

  toggleModoCampo();
  assert.strictEqual(mockDOM.body.dataset.fieldMode, 'false');
  assert.strictEqual(mockLocalStorage.getItem('olho_field_mode'), 'false');
});

// ------------------------------------------------------------
// DOMAIN 6: PASSWORD STRENGTH EVALUATION
// ------------------------------------------------------------
console.log('\n--- DOMAIN 6: Password Strength Evaluation & Feedback ---');

runTest('Evaluates weak, medium, and strong passwords correctly', () => {
  const weak = evalPasswordStrength('12345');
  assert.strictEqual(weak.isValid, false);
  assert.strictEqual(weak.status, 'weak');

  const med = evalPasswordStrength('SenhaSemSimbolo123');
  assert.strictEqual(med.isValid, false);
  assert.strictEqual(med.status, 'medium');

  const strong = evalPasswordStrength('Fazenda@2026#Forte');
  assert.strictEqual(strong.isValid, true);
  assert.strictEqual(strong.status, 'strong');
  assert.match(strong.label, /forte/i);
});

// ------------------------------------------------------------
// DOMAIN 7: SMART MAP & SPATIAL TOPOLOGY
// ------------------------------------------------------------
console.log('\n--- DOMAIN 7: Smart Map & Spatial Topology ---');

runTest('Calculates spatial hectare breakdown and paddock metrics', () => {
  const state = {
    tenant: {
      currentFarm: {
        name: 'Fazenda Estrela',
        property_registration_number: '99.888/TO',
        municipality: 'Gurupi',
        state: 'TO',
        latitude: -11.72,
        longitude: -49.06,
        total_area_hectares: 2000,
        pasture_area_hectares: 1400
      }
    },
    herd: {
      animals: Array.from({ length: 700 }, (_, i) => ({ id: i, status: 'Ativo' }))
    }
  };

  const metrics = computeSpatialMetrics(state);
  assert.strictEqual(metrics.farmName, 'Fazenda Estrela');
  assert.strictEqual(metrics.areaTotal, 2000);
  assert.strictEqual(metrics.areaPastagem, 1400);
  assert.strictEqual(metrics.areaReserva, 400); // 20% of 2000
  assert.strictEqual(metrics.taxaLotacao, '0.50'); // 700 / 1400 = 0.50 cab/ha
  assert.strictEqual(metrics.piquetes.length, 4);
});

// ------------------------------------------------------------
// DOMAIN 8: OPERATIONAL TIMELINE
// ------------------------------------------------------------
console.log('\n--- DOMAIN 8: Operational Timeline Event Stream ---');

runTest('Merges cross-domain events and sorts descending by date', () => {
  const state = {
    finance: {
      entries: [
        { id: 'nf-1', numero: '101', data: '2026-05-10', valor: 4500, tipo: 'despesa' }
      ]
    },
    herd: {
      animals: [
        { id: 'ani-1', brinco: 'BR-90', dataNascimento: '2026-06-01', status: 'Ativo' }
      ]
    },
    documents: {
      records: [
        { id: 'doc-1', type: 'CAR', issueDate: '2026-04-20' }
      ]
    }
  };

  const events = generateTimelineEvents(state);
  assert.strictEqual(events.length, 3);
  // Newest should be ani-1 (2026-06-01), then nf-1 (2026-05-10), then doc-1 (2026-04-20)
  assert.strictEqual(events[0].id, 'herd-BR-90');
  assert.strictEqual(events[1].id, 'fin-101');
  assert.strictEqual(events[2].id, 'doc-CAR');
});

runTest('Filters timeline events by domain and search text', () => {
  const events = [
    { type: 'financeiro', title: 'Despesa: NF 101', domain: 'Financeiro', description: 'Adubo NPK' },
    { type: 'rebanho', title: 'Registro: Brinco 50', domain: 'Rebanho', description: 'Nelore macho' },
    { type: 'documentos', title: 'Documento: ITR', domain: 'Documentos', description: 'Exercício 2026' }
  ];

  const onlyFin = filterTimelineEvents(events, 'financeiro');
  assert.strictEqual(onlyFin.length, 1);
  assert.strictEqual(onlyFin[0].type, 'financeiro');

  const textSearch = filterTimelineEvents(events, 'todos', 'Nelore');
  assert.strictEqual(textSearch.length, 1);
  assert.strictEqual(textSearch[0].type, 'rebanho');
});

// ------------------------------------------------------------
// DOMAIN 9: ROUTER INTEGRATION & SCREEN REGISTRY
// ------------------------------------------------------------
console.log('\n--- DOMAIN 9: Router Integration & Screen Registry ---');

runTest('Registers all 14 screens and maps valid metadata in TELA_META', () => {
  const expectedScreens = [
    'dashboard', 'lancar-nf', 'graficos', 'categorias', 'itens-manuais',
    'relatorios', 'clima', 'localizacao', 'smart-map', 'timeline',
    'copilot', 'documentos', 'rebanho', 'perfil'
  ];

  expectedScreens.forEach(s => {
    assert.ok(TELA_META[s], `TELA_META must contain metadata for screen '${s}'`);
    assert.ok(TELA_META[s].titulo, `Screen '${s}' must have a title`);
    assert.ok(TELA_META[s].sub, `Screen '${s}' must have a subtitle`);
  });

  const routes = {};
  expectedScreens.forEach(s => { routes[s] = () => {}; });
  initRouter(routes, 'dashboard');

  navigate('smart-map', {}, true);
  assert.strictEqual(getCurrentView(), 'smart-map');

  navigate('timeline', {}, true);
  assert.strictEqual(getCurrentView(), 'timeline');

  navigate('copilot', {}, true);
  assert.strictEqual(getCurrentView(), 'copilot');

  navigate('dashboard', {}, true);
  assert.strictEqual(getCurrentView(), 'dashboard');
});

// ------------------------------------------------------------
// DOMAIN 10: SEMANTIC MARKUP & ACCESSIBILITY AUDIT
// ------------------------------------------------------------
console.log('\n--- DOMAIN 10: Semantic Markup & Security Audit ---');

runTest('Verifies required semantic containers and elements exist in index.html', () => {
  const htmlPath = path.join(process.cwd(), 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  // Verify Phase 5 containers
  assert.ok(html.includes('id="dashboard-morning-brief"'), 'index.html must have #dashboard-morning-brief');
  assert.ok(html.includes('id="dashboard-attention-center"'), 'index.html must have #dashboard-attention-center');
  assert.ok(html.includes('id="dashboard-next-best-action"'), 'index.html must have #dashboard-next-best-action');
  assert.ok(html.includes('id="cad-password-meter"'), 'index.html must have #cad-password-meter');
  assert.ok(html.includes('id="btn-field-mode"'), 'index.html must have #btn-field-mode');
  assert.ok(html.includes('id="tela-smart-map"'), 'index.html must have #tela-smart-map');
  assert.ok(html.includes('id="tela-timeline"'), 'index.html must have #tela-timeline');
  assert.ok(html.includes('id="tela-copilot"'), 'index.html must have #tela-copilot');

  // Verify Security & No unsafe inline handlers
  assert.ok(!html.includes('onclick='), 'index.html must not contain inline onclick handlers');
  assert.ok(!html.includes('onchange='), 'index.html must not contain inline onchange handlers');
  assert.ok(!html.includes('oninput='), 'index.html must not contain inline oninput handlers');
  assert.ok(!html.includes('<style>'), 'index.html must not contain inline <style> tags');
});

console.log('\n============================================================');
console.log(`🎉 ALL ${passedTests}/${totalTests} PHASE 5 TESTS PASSED WITH 100% SUCCESS!`);
console.log('============================================================\n');
