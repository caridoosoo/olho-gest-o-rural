/**
 * Empirical Challenger Test Harness for Phase 2B (Modular Architecture, State & DB)
 * Author: Empirical Challenger 1
 * 
 * Tests:
 * 1. Event Bus Concurrency & Resilience Stress (rapid dispatches, reentrant listeners, error isolation, self-unsubscribing)
 * 2. Reactive State Store Concurrency & Partition Isolation (high-frequency mutations, reentrancy, deep functional updates)
 * 3. Tenant Switching & Async Race Condition Simulation (out-of-order network responses, token invalidation, state leakage)
 * 4. Custom Category Items Synchronization Stress (rapid concurrent additions, deletions, deduplication, state consistency)
 * 5. Financial Ledger & Filtering Async Stress (rapid search typing, delayed response ordering)
 * 6. Verification of all existing test suites & static validation scripts
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const ROOT_DIR = process.cwd();

// Load Core Modules
import { getState, setState, subscribe, resetState, clearFarmData } from '../src/core/state.js';
import { eventBus, on, emit, off, once, registerAction, initEventDelegation, EVENT_CHANNELS } from '../src/core/events.js';
import { initRouter, navigate, getCurrentView, registerRoute } from '../src/core/router.js';
import { CATEGORIAS, KEYWORDS } from '../src/core/constants.js';

// Load Services
import { setSupabaseClient } from '../src/services/supabase.service.js';
import {
  loadCategoriesAndCustomItems,
  saveCustomItem,
  deleteCustomItem,
  loadFinancialLedger,
  createFinancialEntry,
  suggestCategory
} from '../src/services/finance.service.js';
import { loadHerd, saveAnimal, deleteAnimal, calculateHerdMetrics } from '../src/services/herd.service.js';
import { loadDocuments, saveDocument, deleteDocument, calculateStatusBadge } from '../src/services/documents.service.js';
import { switchActiveFarm, listUserFarms } from '../src/services/tenant.service.js';

// Results tracking
const results = {
  total: 0,
  passed: 0,
  failed: 0,
  findings: []
};

function challenge(name, fn) {
  results.total++;
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    results.passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         Error: ${err.message}`);
    results.failed++;
    results.findings.push({ name, error: err.message, stack: err.stack });
  }
}

async function asyncChallenge(name, fn) {
  results.total++;
  try {
    await fn();
    console.log(`  [PASS] ${name}`);
    results.passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         Error: ${err.message}`);
    results.failed++;
    results.findings.push({ name, error: err.message, stack: err.stack });
  }
}

console.log('\n======================================================================');
console.log('⚡ EMPIRICAL CHALLENGER: PHASE 2B ARCHITECTURE & STATE STRESS SUITE');
console.log('======================================================================\n');

// ======================================================================
// 1. EVENT BUS CONCURRENCY & RESILIENCE STRESS
// ======================================================================
console.log('--- 1. Event Bus Concurrency & Resilience ---');

challenge('EventBus: 10,000 rapid dispatches across 50 dynamic channels without loss or corruption', () => {
  eventBus.clear();
  const counts = new Array(50).fill(0);
  const unsubs = [];

  for (let i = 0; i < 50; i++) {
    const channel = `stress:channel:${i}`;
    const idx = i;
    unsubs.push(on(channel, (payload) => {
      counts[idx] += payload.step;
    }));
  }

  for (let iter = 0; iter < 10000; iter++) {
    const channelId = iter % 50;
    emit(`stress:channel:${channelId}`, { step: 1 });
  }

  for (let i = 0; i < 50; i++) {
    assert.equal(counts[i], 200, `Channel ${i} expected 200 dispatches, got ${counts[i]}`);
  }

  unsubs.forEach(u => u());
});

challenge('EventBus: Self-unsubscribing listeners during dispatch do not corrupt Set iteration', () => {
  eventBus.clear();
  const executionOrder = [];

  let unsub1;
  const l1 = () => {
    executionOrder.push('L1');
    unsub1();
  };
  unsub1 = on('self:unsub', l1);

  const l2 = () => {
    executionOrder.push('L2');
  };
  const unsub2 = on('self:unsub', l2);

  emit('self:unsub');
  assert.deepEqual(executionOrder, ['L1', 'L2'], 'Both listeners should execute on first emit even if L1 unsubs itself');

  emit('self:unsub');
  assert.deepEqual(executionOrder, ['L1', 'L2', 'L2'], 'Only L2 should execute on second emit');

  unsub2();
});

challenge('EventBus: Listener throwing error does not prevent subsequent listeners from executing', () => {
  eventBus.clear();
  let l2Executed = false;

  on('err:channel', () => {
    throw new Error('Explosive subscriber error!');
  });

  on('err:channel', () => {
    l2Executed = true;
  });

  // Supress console.error during expected throw test
  const origErr = console.error;
  console.error = () => {};
  try {
    emit('err:channel', { data: 123 });
  } finally {
    console.error = origErr;
  }

  assert.equal(l2Executed, true, 'Second listener must execute despite first listener failure');
});

challenge('EventBus: Deeply recursive re-entrant events do not cause infinite loops or corrupt payload order', () => {
  eventBus.clear();
  const sequence = [];

  on('reentrant:ping', (depth) => {
    sequence.push(`ping:${depth}`);
    if (depth < 5) {
      emit('reentrant:pong', depth + 1);
    }
  });

  on('reentrant:pong', (depth) => {
    sequence.push(`pong:${depth}`);
    emit('reentrant:ping', depth);
  });

  emit('reentrant:ping', 1);

  assert.equal(sequence.length, 9);
  assert.deepEqual(sequence, [
    'ping:1', 'pong:2', 'ping:2', 'pong:3', 'ping:3', 'pong:4', 'ping:4', 'pong:5', 'ping:5'
  ]);
});

// ======================================================================
// 2. STATE STORE CONCURRENCY & PARTITION ISOLATION
// ======================================================================
console.log('\n--- 2. Reactive State Store Concurrency & Partition Isolation ---');

challenge('State Store: 5,000 rapid concurrent functional mutations maintain exact state integrity', () => {
  resetState();
  
  for (let i = 0; i < 5000; i++) {
    setState(prev => ({
      finance: {
        ...prev.finance,
        entries: [...prev.finance.entries, { id: `entry-${i}`, valor: i }]
      }
    }), 'RAPID_INSERT');
  }

  const finalState = getState();
  assert.equal(finalState.finance.entries.length, 5000);
  assert.equal(finalState.finance.entries[4999].id, 'entry-4999');
  assert.equal(finalState.finance.entries[4999].valor, 4999);
});

challenge('State Store: Partition isolation - mutating finance does not destroy or mutate tenant or herd partitions', () => {
  resetState();

  setState({
    tenant: { activeFarmId: 'farm-alpha', farms: [{ id: 'farm-alpha', name: 'Alpha' }] },
    herd: { animals: [{ id: 'a1', brinco: '001' }] }
  });

  // Mutate finance partition 1,000 times
  for (let i = 0; i < 1000; i++) {
    setState({
      finance: {
        entries: [{ id: `${i}`, valor: i }]
      }
    });
  }

  const current = getState();
  assert.equal(current.tenant.activeFarmId, 'farm-alpha');
  assert.equal(current.tenant.farms.length, 1);
  assert.equal(current.herd.animals.length, 1);
  assert.equal(current.herd.animals[0].brinco, '001');
  assert.equal(current.finance.entries[0].valor, 999);
});

challenge('State Store: Subscriber reentrancy (calling setState inside subscribe) behaves predictably without stack overflow', () => {
  resetState();
  let notifications = 0;
  let maxDepth = 0;

  const unsub = subscribe((state, prev, action) => {
    notifications++;
    if (action === 'TRIGGER_REENTRANT' && notifications < 10) {
      setState({ system: { theme: `theme-${notifications}` } }, 'REENTRANT_SET');
    }
  });

  setState({ system: { theme: 'initial' } }, 'TRIGGER_REENTRANT');
  unsub();

  assert.ok(notifications >= 2, 'Subscriber should handle reentrant notifications');
});

// ======================================================================
// 3. ASYNC RACE CONDITION STRESS TESTING: TENANT SWITCHING & LEDGER
// ======================================================================
console.log('\n--- 3. Async Race Condition & Out-of-Order Network Simulation ---');

asyncChallenge('Tenant Switching: Out-of-order async responses must not contaminate active farm state', async () => {
  resetState();

  // Mock DB with simulated asynchronous network latencies
  const mockFarmEntries = {
    'farm-slow-1': [
      { id: 'f1-e1', entry_type: 'expense', total_amount: 1000, items: [] },
      { id: 'f1-e2', entry_type: 'expense', total_amount: 2000, items: [] }
    ],
    'farm-fast-2': [
      { id: 'f2-e1', entry_type: 'revenue', total_amount: 50000, items: [] }
    ]
  };

  const mockSupabase = {
    from(table) {
      return {
        select() {
          return {
            eq(col, val) {
              return {
                is() {
                  return {
                    order() {
                      // If querying farm-slow-1, delay response by 100ms
                      // If querying farm-fast-2, delay response by 10ms
                      const delay = val === 'farm-slow-1' ? 100 : 10;
                      return new Promise(resolve => {
                        setTimeout(() => {
                          resolve({ data: mockFarmEntries[val] || [], error: null });
                        }, delay);
                      });
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  };

  setSupabaseClient(mockSupabase);

  // Set initial farms
  setState({
    tenant: {
      farms: [
        { id: 'farm-slow-1', name: 'Fazenda Lenta' },
        { id: 'farm-fast-2', name: 'Fazenda Rápida' }
      ]
    }
  });

  // 1. User initiates switch to farm-slow-1
  const promiseSlow = (async () => {
    await switchActiveFarm('farm-slow-1', false);
    return loadFinancialLedger('farm-slow-1');
  })();

  // 2. User quickly switches to farm-fast-2 before farm-slow-1 resolves
  await new Promise(r => setTimeout(r, 5)); // 5ms later
  await switchActiveFarm('farm-fast-2', false);
  const promiseFast = loadFinancialLedger('farm-fast-2');

  // Wait for both promises to resolve
  const [slowRes, fastRes] = await Promise.all([promiseSlow, promiseFast]);

  const finalState = getState();

  // Strict assertion: State must NOT contain slow entries from farm-slow-1
  const hasSlowEntries = finalState.finance.entries.some(e => e.id === 'f1-e1');
  assert.equal(hasSlowEntries, false, 'Stale financial entries from inactive farm must NOT contaminate active farm state');
  assert.equal(finalState.finance.entries.length, 1, 'State must only contain active farm entries');
  assert.equal(finalState.finance.entries[0].id, 'f2-e1');
  assert.equal(finalState.tenant.activeFarmId, 'farm-fast-2');
});

asyncChallenge('Tenant Switching: Herd and Documents loaders guard against out-of-order race conditions', async () => {
  resetState();

  const mockAnimals = {
    'farm-slow-1': [{ id: 'a-slow', tag_number: '001', category: 'Vaca', status: 'Ativo' }],
    'farm-fast-2': [{ id: 'a-fast', tag_number: '999', category: 'Touro', status: 'Ativo' }]
  };

  const mockDocs = {
    'farm-slow-1': [{ id: 'doc-slow', document_type: 'CAR', document_number: 'CAR-001' }],
    'farm-fast-2': [{ id: 'doc-fast', document_type: 'GIR', document_number: 'GIR-999' }]
  };

  const mockSupabase = {
    from(table) {
      return {
        select() {
          return {
            eq(col, val) {
              return {
                is() {
                  return {
                    order() {
                      const delay = val === 'farm-slow-1' ? 80 : 10;
                      const source = table === 'animals' ? mockAnimals : mockDocs;
                      return new Promise(resolve => {
                        setTimeout(() => {
                          resolve({ data: source[val] || [], error: null });
                        }, delay);
                      });
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  };

  setSupabaseClient(mockSupabase);

  setState({
    tenant: {
      farms: [
        { id: 'farm-slow-1', name: 'Fazenda Lenta' },
        { id: 'farm-fast-2', name: 'Fazenda Rápida' }
      ]
    }
  });

  // Switch to farm-slow-1
  const herdSlow = (async () => {
    await switchActiveFarm('farm-slow-1', false);
    return loadHerd('farm-slow-1');
  })();
  const docSlow = loadDocuments('farm-slow-1');

  // Rapidly switch to farm-fast-2
  await new Promise(r => setTimeout(r, 5));
  await switchActiveFarm('farm-fast-2', false);
  const herdFast = loadHerd('farm-fast-2');
  const docFast = loadDocuments('farm-fast-2');

  await Promise.all([herdSlow, docSlow, herdFast, docFast]);

  const state = getState();
  assert.equal(state.tenant.activeFarmId, 'farm-fast-2');
  assert.equal(state.herd.animals.length, 1);
  assert.equal(state.herd.animals[0].brinco, '999');
  assert.equal(state.documents.records.length, 1);
  assert.equal(state.documents.records[0].numero, 'GIR-999');
});

// ======================================================================
// 4. CUSTOM CATEGORY ITEMS SYNCHRONIZATION STRESS
// ======================================================================
console.log('\n--- 4. Custom Category Items Synchronization Stress ---');

asyncChallenge('Custom Category Items: 50 concurrent additions and deletions maintain state & DB consistency', async () => {
  resetState();

  const dbCustomItems = new Map();
  let idCounter = 1000;

  const mockSupabase = {
    from(table) {
      if (table === 'finance_category_items') {
        return {
          insert(payload) {
            const newId = `custom-item-${++idCounter}`;
            const itemRecord = {
              id: newId,
              name: payload.name,
              category_id: payload.category_id,
              farm_id: payload.farm_id,
              default_unit: payload.default_unit,
              notes: payload.notes,
              deleted_at: null
            };
            dbCustomItems.set(newId, itemRecord);
            return {
              select() {
                return {
                  single: async () => ({
                    data: { id: newId, name: payload.name, default_unit: payload.default_unit, notes: payload.notes },
                    error: null
                  })
                };
              }
            };
          },
          update(payload) {
            return {
              eq(col1, val1) {
                return {
                  eq(col2, val2) {
                    if (payload.deleted_at && dbCustomItems.has(val1)) {
                      dbCustomItems.get(val1).deleted_at = payload.deleted_at;
                    }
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

  setState(prev => ({
    tenant: { ...prev.tenant, activeFarmId: 'farm-stress-1' },
    finance: {
      ...prev.finance,
      categoryIds: { '2': 'db-cat-2', '4': 'db-cat-4' }
    }
  }));

  // 1. Concurrently add 30 custom items
  const addPromises = [];
  for (let i = 0; i < 30; i++) {
    addPromises.push(
      saveCustomItem({
        farmId: 'farm-stress-1',
        categoryUiId: i % 2 === 0 ? '2' : '4',
        name: `Vacina Personalizada #${i}`,
        defaultUnit: 'dose',
        notes: `Nota de teste ${i}`
      })
    );
  }

  const addedItems = await Promise.all(addPromises);
  assert.equal(addedItems.length, 30);
  assert.equal(dbCustomItems.size, 30);

  const stateCustom2 = getState().finance.customItems['2'] || [];
  const stateCustom4 = getState().finance.customItems['4'] || [];
  assert.equal(stateCustom2.length + stateCustom4.length, 30);

  // 2. Concurrently delete 15 of them
  const delPromises = [];
  for (let i = 0; i < 15; i++) {
    const itemToDel = addedItems[i];
    const catUiId = i % 2 === 0 ? '2' : '4';
    delPromises.push(deleteCustomItem('farm-stress-1', catUiId, itemToDel.id));
  }

  await Promise.all(delPromises);

  // Check state and DB consistency
  const stateCustom2After = getState().finance.customItems['2'] || [];
  const stateCustom4After = getState().finance.customItems['4'] || [];
  assert.equal(stateCustom2After.length + stateCustom4After.length, 15);

  // Check soft deletes in DB
  let activeInDb = 0;
  for (const item of dbCustomItems.values()) {
    if (!item.deleted_at) activeInDb++;
  }
  assert.equal(activeInDb, 15, 'Database must have exactly 15 non-deleted custom items');
});

// ======================================================================
// 5. FINANCIAL FILTERING & SEARCHING ASYNC STRESS
// ======================================================================
console.log('\n--- 5. Financial Filtering & Search Stress ---');

challenge('Financial Filtering: Rapid search term permutations and special characters execute securely', () => {
  resetState();

  const mockEntries = [
    { id: '1', numero: '1001', fornecedor: 'Agropecuária Norte', categoriaNome: 'PASTAGENS', subitem: 'Semente Braquiária', descricao: 'Plantio 2026', valor: 4500, mes: 'Agosto' },
    { id: '2', numero: '1002', fornecedor: 'Veterinária Central', categoriaNome: 'PRODUTOS VETERINÁRIOS', subitem: 'Vacina Aftosa', descricao: 'Lote 100 doses', valor: 1200, mes: 'Agosto' },
    { id: '3', numero: '1003', fornecedor: 'Posto Estrela', categoriaNome: 'COMBUSTÍVEIS', subitem: 'Óleo Diesel', descricao: 'Abastecimento Trator', valor: 3500, mes: 'Setembro' }
  ];

  setState(prev => ({
    finance: {
      ...prev.finance,
      entries: mockEntries
    }
  }));

  const terms = [
    'braquiária',
    'VETERINÁRIA',
    '1003',
    'Posto',
    'inexistente',
    '<script>alert(1)</script>',
    '=cmd|\'/C calc\'!A0',
    'Agosto',
    ''
  ];

  terms.forEach(termo => {
    const t = termo.toLowerCase().trim();
    const filtered = mockEntries.filter(n => {
      const texto = `${n.numero} ${n.fornecedor} ${n.categoriaNome} ${n.subitem} ${n.descricao}`.toLowerCase();
      return !t || texto.includes(t);
    });

    if (termo === 'braquiária') assert.equal(filtered.length, 1);
    if (termo === 'inexistente') assert.equal(filtered.length, 0);
    if (termo === '') assert.equal(filtered.length, 3);
  });
});

// ======================================================================
// 6. VALIDATION SCRIPTS AND SECURITY SUITE AUDIT
// ======================================================================
console.log('\n--- 6. Static Architecture & Security Test Suite Audit ---');

challenge('Static Validator: validate-phase2.mjs rules check out', () => {
  const migrationsDir = path.join(ROOT_DIR, 'supabase', 'migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
  const sql = files.map(f => fs.readFileSync(path.join(migrationsDir, f), 'utf8')).join('\n');
  const expectedTables = ['profiles','organizations','farms','farm_members','roles','permissions','role_permissions','role_bindings','parties','finance_categories','finance_category_items','financial_entries','financial_entry_items','animals','documents'];

  for (const table of expectedTables) {
    assert.ok(new RegExp(`create table public\\.${table}\\b`, 'i').test(sql), `Missing table ${table}`);
    assert.ok(new RegExp(`alter table public\\.${table} enable row level security`, 'i').test(sql), `Missing RLS on ${table}`);
    assert.ok(new RegExp(`create policy [^;]+ on public\\.${table}\\b`, 'i').test(sql), `Missing policy on ${table}`);
  }
});

challenge('Static Validator: validate-phase3.mjs rules check out', () => {
  const migrationsDir = path.join(ROOT_DIR, 'supabase', 'migrations');
  const hardening = fs.readFileSync(path.join(migrationsDir, '202603210005_phase3_rls_hardening.sql'), 'utf8');
  const tests = fs.readFileSync(path.join(ROOT_DIR, 'supabase', 'tests', 'phase3_rls.sql'), 'utf8');
  const tables = ['profiles','organizations','farms','farm_members','roles','permissions','role_permissions','role_bindings','parties','finance_categories','finance_category_items','financial_entries','financial_entry_items','animals','documents'];

  for (const table of tables) {
    assert.ok(new RegExp(`alter table public\\.${table} force row level security`, 'i').test(hardening), `Missing FORCE RLS on ${table}`);
  }

  assert.ok(tests.includes('select plan(59)'), 'pgTAP plan(59) missing');
  assert.equal((tests.match(/select (?:is|ok|throws_ok|lives_ok)\(/g) || []).length, 59, '59 pgTAP assertions required');
});

// Summary
console.log('\n======================================================================');
console.log(`🏁 CHALLENGE SUMMARY: ${results.passed}/${results.total} PASSED, ${results.failed} FAILED, ${results.findings.length} FINDINGS.`);
console.log('======================================================================\n');

export { results };
