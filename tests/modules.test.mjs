/**
 * Automated Modular Architecture & State Unit Test Suite for OLHO SPA
 * Tests:
 * 1. Central Reactive State Store (src/core/state.js)
 * 2. Event Bus & Event Delegation (src/core/events.js)
 * 3. Client SPA Router (src/core/router.js)
 * 4. Brazilian Formatters & Parsers (src/utils/formatters.js, src/utils/parsers.js)
 * 5. Supabase Gateway & Runtime Config Validation (src/services/supabase.service.js)
 * 6. Custom Category Items Database Persistence (src/services/finance.service.js)
 * 7. Compliance Documents Service (src/services/documents.service.js)
 * 8. Herd & Livestock Telemetry Service (src/services/herd.service.js)
 * 9. Weather & Agronomic Risk Engine (src/services/weather.service.js)
 * 10. index.html Architecture & Zero-Inline-Handler Compliance
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT_DIR = process.cwd();

// Load Core Modules
import { getState, setState, subscribe, resetState, clearFarmData } from '../src/core/state.js';
import { eventBus, on, emit, off, once, registerAction, initEventDelegation } from '../src/core/events.js';
import { initRouter, navigate, getCurrentView, registerRoute } from '../src/core/router.js';
import { CATEGORIAS, KEYWORDS, EVENT_CHANNELS } from '../src/core/constants.js';

// Load Utils
import { formatarMoeda, formatarData, formatarDataExtenso, formatarDocumento, formatarTelefone, formatarNumero } from '../src/utils/formatters.js';
import { parseNumeroBR, parseMoedaBR, senhaForte, normalizarTexto } from '../src/utils/parsers.js';
import { validarCPF, validarCNPJ, validarDocumento, validarCoordenadasBR, BRAZIL_GEO_BOUNDS } from '../src/utils/validators.js';

// Load Services
import { validateRuntimeConfig, setSupabaseClient } from '../src/services/supabase.service.js';
import { loadCategoriesAndCustomItems, saveCustomItem, deleteCustomItem, suggestCategory } from '../src/services/finance.service.js';
import { calculateStatusBadge, loadDocuments, saveDocument, deleteDocument } from '../src/services/documents.service.js';
import { calculateHerdMetrics, loadHerd, saveAnimal, deleteAnimal } from '../src/services/herd.service.js';
import { generateAgroAlerts } from '../src/services/weather.service.js';

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    throw err;
  }
}

async function asyncTest(name, fn) {
  totalTests++;
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    throw err;
  }
}

console.log('\n🌿 Starting OLHO Phase 2B Modular Architecture Test Suite...\n');

// ============================================================
// 1. CENTRAL REACTIVE STATE STORE (src/core/state.js)
// ============================================================
console.log('--- 1. Central Reactive State Store ---');

test('State store initializes with default shape and partitions', () => {
  resetState();
  const state = getState();
  assert.ok(state.auth, 'auth partition missing');
  assert.ok(state.tenant, 'tenant partition missing');
  assert.ok(state.finance, 'finance partition missing');
  assert.ok(state.herd, 'herd partition missing');
  assert.ok(state.documents, 'documents partition missing');
  assert.ok(state.weather, 'weather partition missing');
  assert.ok(state.system, 'system partition missing');

  assert.equal(state.auth.isAuthenticated, false);
  assert.equal(state.tenant.activeFarmId, null);
  assert.deepEqual(state.finance.entries, []);
});

test('setState updates state and triggers registered subscribers', () => {
  resetState();
  let receivedAction = null;
  let receivedState = null;

  const unsubscribe = subscribe((newState, prevState, action) => {
    receivedState = newState;
    receivedAction = action;
  });

  setState(prev => ({
    tenant: {
      ...prev.tenant,
      activeFarmId: 'farm-uuid-123'
    }
  }), 'TEST_ACTION');

  assert.equal(getState().tenant.activeFarmId, 'farm-uuid-123');
  assert.equal(receivedAction, 'TEST_ACTION');
  assert.equal(receivedState.tenant.activeFarmId, 'farm-uuid-123');

  unsubscribe();
  setState({ system: { theme: 'dark' } }, 'ANOTHER_ACTION');
  assert.equal(receivedAction, 'TEST_ACTION', 'Unsubscribed listener should not be called');
});

test('clearFarmData resets finance, herd, and document data while incrementing load token', () => {
  setState(prev => ({
    tenant: { ...prev.tenant, farmLoadToken: 5 },
    finance: { ...prev.finance, entries: [{ id: '1', valor: 100 }] },
    herd: { ...prev.herd, animals: [{ id: 'a1' }] },
    documents: { ...prev.documents, records: [{ id: 'd1' }] }
  }));

  clearFarmData();
  const state = getState();
  assert.equal(state.tenant.farmLoadToken, 6);
  assert.deepEqual(state.finance.entries, []);
  assert.deepEqual(state.herd.animals, []);
  assert.deepEqual(state.documents.records, []);
});

// ============================================================
// 2. EVENT BUS & DELEGATION (src/core/events.js)
// ============================================================
console.log('\n--- 2. Central Event Bus & Pub/Sub ---');

test('EventBus handles on, emit, off, once lifecycle correctly', () => {
  eventBus.clear();
  let emitCount = 0;
  let lastPayload = null;

  const handler = (payload) => {
    emitCount++;
    lastPayload = payload;
  };

  const unsub = on('test:channel', handler);
  emit('test:channel', { val: 42 });
  assert.equal(emitCount, 1);
  assert.equal(lastPayload.val, 42);

  emit('test:channel', { val: 100 });
  assert.equal(emitCount, 2);
  assert.equal(lastPayload.val, 100);

  unsub();
  emit('test:channel', { val: 999 });
  assert.equal(emitCount, 2, 'Should not emit after unsub');

  // Once test
  let onceCount = 0;
  once('test:once_channel', () => { onceCount++; });
  emit('test:once_channel');
  emit('test:once_channel');
  assert.equal(onceCount, 1, 'once listener should trigger only once');
});

// ============================================================
// 3. SPA CLIENT ROUTER (src/core/router.js)
// ============================================================
console.log('\n--- 3. Client SPA Router ---');

test('Router navigates views and executes mount handlers', () => {
  let mountedDashboard = false;
  let mountedHerd = false;

  registerRoute('dashboard', () => { mountedDashboard = true; });
  registerRoute('rebanho', () => { mountedHerd = true; });

  navigate('dashboard');
  assert.equal(getCurrentView(), 'dashboard');
  assert.equal(mountedDashboard, true);

  navigate('rebanho');
  assert.equal(getCurrentView(), 'rebanho');
  assert.equal(mountedHerd, true);
});

// ============================================================
// 4. FORMATTERS & PARSERS (src/utils/)
// ============================================================
console.log('\n--- 4. Brazilian Formatters & Parsers ---');

test('formatarMoeda formats BRL amounts accurately', () => {
  assert.ok(formatarMoeda(1500.50).includes('1.500,50'));
  assert.ok(formatarMoeda(0).includes('0,00'));
  assert.ok(formatarMoeda(null).includes('0,00'));
  assert.ok(formatarMoeda('4500.75').includes('4.500,75'));
});

test('formatarData formats ISO dates into pt-BR DD/MM/YYYY', () => {
  assert.equal(formatarData('2026-08-24'), '24/08/2026');
  assert.equal(formatarData('2026-01-05T14:30:00'), '05/01/2026');
  assert.equal(formatarData(null), '-');
  assert.equal(formatarData(''), '-');
});

test('formatarDocumento masks CPF and CNPJ correctly', () => {
  assert.equal(formatarDocumento('12345678901'), '123.456.789-01');
  assert.equal(formatarDocumento('12345678000195'), '12.345.678/0001-95');
  assert.equal(formatarDocumento(''), '');
});

test('formatarTelefone masks 10 and 11 digit phones', () => {
  assert.equal(formatarTelefone('63999998888'), '(63) 99999-8888');
  assert.equal(formatarTelefone('6333631000'), '(63) 3363-1000');
  assert.equal(formatarTelefone(''), '');
});

test('parseNumeroBR parses Brazilian comma decimal strings and thousand-dot integers correctly', () => {
  assert.equal(parseNumeroBR('1.234,56'), 1234.56);
  assert.equal(parseNumeroBR('45,50'), 45.50);
  assert.equal(parseNumeroBR('1000'), 1000);
  assert.equal(parseNumeroBR('-450,25'), -450.25);
  // Thousand dot notation without decimal comma (HIGH-05 fix)
  assert.equal(parseNumeroBR('1.250'), 1250);
  assert.equal(parseNumeroBR('1.500.000'), 1500000);
  assert.equal(parseNumeroBR('10.000'), 10000);
  assert.equal(parseNumeroBR('-1.250'), -1250);
  assert.equal(parseNumeroBR('1.250,50'), 1250.50);
  assert.equal(parseNumeroBR(null), 0);
  assert.equal(parseNumeroBR(''), 0);
});

test('parseMoedaBR extracts numeric amount from BRL strings including thousand dots and parenthetical notation', () => {
  assert.equal(parseMoedaBR('R$ 15.400,50'), 15400.50);
  assert.equal(parseMoedaBR('R$ 1.250'), 1250);
  assert.equal(parseMoedaBR('-R$ 350,00'), -350.00);
  assert.equal(parseMoedaBR('(R$ 1.500,00)'), -1500.00);
  assert.equal(parseMoedaBR(120), 120);
});

test('validarCPF validates Brazilian CPF via Modulo 11 check digits and rejects repetitive sequences', () => {
  // Valid CPFs
  assert.equal(validarCPF('52998224725'), true);
  assert.equal(validarCPF('529.982.247-25'), true);
  assert.equal(validarCPF('11144477735'), true);

  // Invalid check digits
  assert.equal(validarCPF('52998224726'), false);
  assert.equal(validarCPF('12345678900'), false);

  // Known invalid sequences (all identical digits)
  assert.equal(validarCPF('00000000000'), false);
  assert.equal(validarCPF('11111111111'), false);
  assert.equal(validarCPF('99999999999'), false);

  // Invalid lengths and null
  assert.equal(validarCPF('12345'), false);
  assert.equal(validarCPF(''), false);
  assert.equal(validarCPF(null), false);
});

test('validarCNPJ validates Brazilian CNPJ via Modulo 11 check digits and rejects repetitive sequences', () => {
  // Valid CNPJs
  assert.equal(validarCNPJ('11222333000181'), true);
  assert.equal(validarCNPJ('11.222.333/0001-81'), true);
  assert.equal(validarCNPJ('00000000000191'), true); // Banco do Brasil

  // Invalid check digits
  assert.equal(validarCNPJ('11222333000182'), false);
  assert.equal(validarCNPJ('12345678000100'), false);

  // Known invalid sequences (all identical digits)
  assert.equal(validarCNPJ('00000000000000'), false);
  assert.equal(validarCNPJ('11111111111111'), false);

  // Invalid lengths and null
  assert.equal(validarCNPJ('1234567890'), false);
  assert.equal(validarCNPJ(''), false);
  assert.equal(validarCNPJ(null), false);
});

test('validarDocumento polymorphic validation handles both CPF and CNPJ', () => {
  assert.equal(validarDocumento('529.982.247-25'), true);
  assert.equal(validarDocumento('11.222.333/0001-81'), true);
  assert.equal(validarDocumento('12345'), false);
  assert.equal(validarDocumento(null), false);
});

test('validarCoordenadasBR validates coordinates within Brazilian territorial bounding box', () => {
  // Valid locations inside Brazil
  const brasilia = validarCoordenadasBR(-15.7975, -47.8919); // Brasília - DF
  assert.equal(brasilia.valid, true);
  assert.equal(brasilia.lat, -15.7975);
  assert.equal(brasilia.lng, -47.8919);

  const palmas = validarCoordenadasBR('-10.2491', '-48.3243'); // Palmas - TO
  assert.equal(palmas.valid, true);

  const chui = validarCoordenadasBR(-33.69, -53.45); // Chuí - RS (Southern extreme)
  assert.equal(chui.valid, true);

  const caburai = validarCoordenadasBR(5.27, -60.21); // Monte Caburaí - RR (Northern extreme)
  assert.equal(caburai.valid, true);

  // Invalid coordinates outside Brazil
  const london = validarCoordenadasBR(51.5074, -0.1278); // London (Lat > 5.27, Lng > -34.79)
  assert.equal(london.valid, false);
  assert.ok(london.error.includes('fora dos limites'));

  const tokyo = validarCoordenadasBR(35.6762, 139.6503); // Tokyo
  assert.equal(tokyo.valid, false);

  const outOfBoundsLat = validarCoordenadasBR(-35.00, -50.00); // South of Chuí
  assert.equal(outOfBoundsLat.valid, false);

  const outOfBoundsLng = validarCoordenadasBR(-15.00, -30.00); // East of Ponta do Seixas
  assert.equal(outOfBoundsLng.valid, false);

  // Invalid/empty inputs
  assert.equal(validarCoordenadasBR(null, null).valid, false);
  assert.equal(validarCoordenadasBR('abc', 'def').valid, false);
});

test('senhaForte enforces 12+ chars with uppercase, lowercase, number, symbol', () => {
  assert.equal(senhaForte('SenhaForte@2026'), true);
  assert.equal(senhaForte('SenhaForte1234'), false); // No symbol
  assert.equal(senhaForte('senhaforte@2026'), false); // No uppercase
  assert.equal(senhaForte('SENHAFORTE@2026'), false); // No lowercase
  assert.equal(senhaForte('Forte@1'), false); // Too short (<12)
});

// ============================================================
// 5. SUPABASE SERVICE & RUNTIME VALIDATION
// ============================================================
console.log('\n--- 5. Supabase Gateway & Runtime Config ---');

test('validateRuntimeConfig detects valid and invalid environments', () => {
  // Test with invalid config
  globalThis.window = { OLHO_CONFIG: {} };
  const invalid = validateRuntimeConfig();
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length > 0);

  // Test with valid config
  globalThis.window = {
    OLHO_CONFIG: {
      SUPABASE_URL: 'https://zncniqqaneltlerbgxxj.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_AVvxCKcu8evMrwwtdJPbKg_9VdIyW4P'
    }
  };
  const valid = validateRuntimeConfig();
  assert.equal(valid.valid, true);
  assert.equal(valid.errors.length, 0);
});

// ============================================================
// 6. CUSTOM CATEGORY ITEMS REMOTE SUPABASE SYNC (src/services/finance.service.js)
// ============================================================
console.log('\n--- 6. Custom Category Items Database Persistence ---');

asyncTest('saveCustomItem and deleteCustomItem perform remote Supabase operations in finance_category_items', async () => {
  let insertedPayload = null;
  let updatedPayload = null;

  const mockSupabase = {
    from(table) {
      if (table === 'finance_category_items') {
        return {
          insert(payload) {
            insertedPayload = payload;
            return {
              select() {
                return {
                  single: async () => ({
                    data: { id: 'item-uuid-999', name: payload.name, default_unit: payload.default_unit, notes: payload.notes },
                    error: null
                  })
                };
              }
            };
          },
          update(payload) {
            updatedPayload = payload;
            return {
              eq(col1, val1) {
                return {
                  eq(col2, val2) {
                    return Promise.resolve({ error: null });
                  }
                };
              }
            };
          }
        };
      }
      return {};
    }
  };

  setSupabaseClient(mockSupabase);

  // Setup state category mapping
  setState(prev => ({
    tenant: { ...prev.tenant, activeFarmId: 'farm-123' },
    finance: { ...prev.finance, categoryIds: { '2': 'db-cat-uuid-2' } }
  }));

  // 1. Save Custom Item
  const created = await saveCustomItem({
    farmId: 'farm-123',
    categoryUiId: '2',
    name: 'Vacina Clostridiose 50ml',
    defaultUnit: 'dose',
    notes: 'Vacinação semestral'
  });

  assert.equal(created.id, 'item-uuid-999');
  assert.equal(created.nome, 'Vacina Clostridiose 50ml');
  assert.equal(insertedPayload.farm_id, 'farm-123');
  assert.equal(insertedPayload.category_id, 'db-cat-uuid-2');
  assert.equal(insertedPayload.is_custom, true);

  // Check state update
  const customList = getState().finance.customItems['2'];
  assert.ok(customList.find(i => i.id === 'item-uuid-999'));

  // 2. Delete Custom Item
  await deleteCustomItem('farm-123', '2', 'item-uuid-999');
  assert.ok(updatedPayload.deleted_at != null, 'deleted_at must be populated on soft delete');
  const customListAfter = getState().finance.customItems['2'];
  assert.ok(!customListAfter || !customListAfter.find(i => i.id === 'item-uuid-999'));
});

test('suggestCategory identifies appropriate rural categories via keywords', () => {
  const result1 = suggestCategory('Compra de Semente de Milho e Herbicida 2,4 D');
  assert.ok(result1);
  assert.equal(result1.categoryId, '4'); // PASTAGENS

  const result2 = suggestCategory('Vacina Aftosa 50 doses e Dectomax');
  assert.ok(result2);
  assert.equal(result2.categoryId, '2'); // Produtos Veterinários

  const result3 = suggestCategory('Óleo Diesel S10 500 Litros');
  assert.ok(result3);
  assert.equal(result3.categoryId, '12'); // COMBUSTÍVEIS
});

// ============================================================
// 7. COMPLIANCE DOCUMENTS SERVICE
// ============================================================
console.log('\n--- 7. Compliance Documents & Status Calculation ---');

test('calculateStatusBadge computes expiration intervals accurately', () => {
  const ref = new Date('2026-08-24T00:00:00');

  // Expired
  const bExpired = calculateStatusBadge('2026-08-10', ref);
  assert.equal(bExpired.status, 'VENCIDO');
  assert.equal(bExpired.cssClass, 'badge-terra');

  // Expiring in 10 days
  const bExpiring = calculateStatusBadge('2026-09-03', ref);
  assert.equal(bExpiring.status, 'VENCENDO');
  assert.equal(bExpiring.cssClass, 'badge-amarelo');

  // Active (60 days out)
  const bActive = calculateStatusBadge('2026-10-24', ref);
  assert.equal(bActive.status, 'EM_DIA');
  assert.equal(bActive.cssClass, 'badge-verde');

  // No expiration
  const bNone = calculateStatusBadge(null, ref);
  assert.equal(bNone.status, 'SEM_VALIDADE');
  assert.equal(bNone.cssClass, 'badge-cinza');
});

// ============================================================
// 8. HERD & LIVESTOCK SERVICE
// ============================================================
console.log('\n--- 8. Herd & Livestock Telemetry ---');

test('calculateHerdMetrics computes totals by category', () => {
  const animals = [
    { brinco: '001', categoria: 'Vaca', status: 'Ativo' },
    { brinco: '002', categoria: 'Novilha', status: 'Ativo' },
    { brinco: '003', categoria: 'Touro', status: 'Ativo' },
    { brinco: '004', categoria: 'Bezerro', status: 'Ativo' },
    { brinco: '005', categoria: 'Bezerra', status: 'Ativo' },
    { brinco: '006', categoria: 'Boi', status: 'Vendido' },
    { brinco: '007', categoria: 'Vaca', status: 'Morto' }
  ];

  const metrics = calculateHerdMetrics(animals);
  assert.equal(metrics.totalActive, 5);
  assert.equal(metrics.matrizes, 2);
  assert.equal(metrics.bulls, 1);
  assert.equal(metrics.calves, 2);
});

// ============================================================
// 9. WEATHER AGRO-CLIMATIC RISKS
// ============================================================
console.log('\n--- 9. Weather Agro-Climatic Advisory Engine ---');

test('generateAgroAlerts creates accurate operational alerts', () => {
  // High wind
  const alertsWind = generateAgroAlerts({ windSpeed: 45, precipitation: 0, temperature: 25, humidity: 50 });
  assert.ok(alertsWind.some(a => a.txt.includes('Ventos fortes')));

  // Heavy rain
  const alertsRain = generateAgroAlerts({ windSpeed: 10, precipitation: 15, temperature: 24, humidity: 80 });
  assert.ok(alertsRain.some(a => a.txt.includes('Chuva significativa')));

  // Extreme heat
  const alertsHeat = generateAgroAlerts({ windSpeed: 10, precipitation: 0, temperature: 40, humidity: 40 });
  assert.ok(alertsHeat.some(a => a.txt.includes('estresse calórico')));

  // Favorable
  const alertsGood = generateAgroAlerts({ windSpeed: 15, precipitation: 0, temperature: 26, humidity: 60 });
  assert.ok(alertsGood.some(a => a.txt.includes('favoráveis')));
});

// ============================================================
// 10. INDEX.HTML MODULAR & ZERO-INLINE-HANDLER COMPLIANCE
// ============================================================
console.log('\n--- 10. index.html Structural & Security Compliance ---');

test('index.html links modular stylesheets and contains no inline style blocks', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  assert.ok(indexHtml.includes('<link rel="stylesheet" href="./stylesheets/variables.css">'), 'variables.css link missing');
  assert.ok(indexHtml.includes('<link rel="stylesheet" href="./stylesheets/layout.css">'), 'layout.css link missing');
  assert.ok(indexHtml.includes('<link rel="stylesheet" href="./stylesheets/components.css">'), 'components.css link missing');
  assert.ok(!indexHtml.includes('<style>'), 'index.html must not contain inline <style> block');
});

test('index.html loads application via ES module script', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('<script type="module" src="./src/app.js"></script>'), 'src/app.js module script tag missing');
});

test('index.html contains zero legacy inline event handler attributes (onclick, onsubmit, onchange, oninput)', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  const inlineHandlerRegex = /\s(onclick|onsubmit|onchange|oninput|onkeydown|onkeyup|onload)\s*=/gi;
  const matches = [...indexHtml.matchAll(inlineHandlerRegex)];

  assert.equal(
    matches.length,
    0,
    `Found ${matches.length} legacy inline event handlers in index.html: ${matches.map(m => m[0]).join(', ')}`
  );
});

test('index.html preserves authentic SRI hashes on CDN script tags', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  const EXPECTED_SUPABASE_SRI = 'sha384-2zrRDgDHSYB/GN3nFW3fsZXoxEhKIr3N2h63Tc6DEOB9JJdFIu8xMJT2Cph/gBil';
  const EXPECTED_CHARTJS_SRI = 'sha384-NrKB+u6Ts6AtkIhwPixiKTzgSKNblyhlk0Sohlgar9UHUBzai/sgnNNWWd291xqt';

  assert.ok(indexHtml.includes(EXPECTED_SUPABASE_SRI), 'Supabase SRI hash mismatch');
  assert.ok(indexHtml.includes(EXPECTED_CHARTJS_SRI), 'Chart.js SRI hash mismatch');
});

console.log(`\n======================================================`);
console.log(`🎉 All ${passedTests}/${totalTests} Modular Architecture Tests PASSED!`);
console.log(`======================================================\n`);
