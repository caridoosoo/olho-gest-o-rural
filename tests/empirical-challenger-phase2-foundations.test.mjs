/**
 * Empirical Challenger Test Harness: Phase 2 Foundation Remediation
 * Author: Empirical Challenger 1
 * Workspace: c:\OLHO\.agents\challenger_phase2_1\
 * 
 * Objective:
 * 1. Simulate 1,000 rapid concurrent tenant switches with random latency delay responses to ensure zero state leakage.
 * 2. Fuzz 10,000 edge-case numeric inputs (thousand dots, mixed commas, scientific notations, invalid chars).
 * 3. Test CPF and CNPJ Modulo 11 check-digit validity across 50 valid and 50 invalid generated numbers.
 * 4. Test Geo bounding box with coordinates on, inside, and outside Brazilian borders.
 */

import assert from 'node:assert/strict';
import { getState, setState, subscribe, resetState, clearFarmData } from '../src/core/state.js';
import { setSupabaseClient } from '../src/services/supabase.service.js';
import { switchActiveFarm } from '../src/services/tenant.service.js';
import { loadFinancialLedger, loadCategoriesAndCustomItems } from '../src/services/finance.service.js';
import { loadHerd } from '../src/services/herd.service.js';
import { loadDocuments } from '../src/services/documents.service.js';
import { parseNumeroBR, parseMoedaBR } from '../src/utils/parsers.js';
import { validarCPF, validarCNPJ, validarDocumento, validarCoordenadasBR, BRAZIL_GEO_BOUNDS } from '../src/utils/validators.js';

const testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  suites: [],
  leakageViolations: 0,
  fuzzErrors: 0,
  cpfErrors: 0,
  cnpjErrors: 0,
  geoErrors: 0
};

function recordTest(suiteName, testName, passed, error = null) {
  testResults.total++;
  if (passed) {
    testResults.passed++;
    console.log(`  ✓ [PASS] ${testName}`);
  } else {
    testResults.failed++;
    console.error(`  ✗ [FAIL] ${testName} -> ${error}`);
  }
}

console.log('\n================================================================================');
console.log('⚡ EMPIRICAL CHALLENGER: PHASE 2 FOUNDATION REMEDIATION HARNESS');
console.log('================================================================================\n');

// ================================================================================
// HARNESS 1: 1,000 RAPID CONCURRENT TENANT SWITCHES WITH RANDOM LATENCY SIMULATION
// ================================================================================
async function runTenantConcurrencyStress() {
  console.log('--- 1. CONCURRENCY: 1,000 RAPID TENANT SWITCHES & OUT-OF-ORDER DELAYS ---');
  resetState();

  const NUM_FARMS = 10;
  const NUM_SWITCHES = 1000;
  const farms = [];
  const farmLedgers = {};
  const farmHerds = {};
  const farmDocs = {};

  // Setup 10 unique farms with unique identifiers and records
  for (let f = 0; f < NUM_FARMS; f++) {
    const farmId = `farm-uuid-${f}`;
    farms.push({
      id: farmId,
      name: `Fazenda Experimental ${f}`,
      organization_id: `org-uuid-${f}`
    });

    farmLedgers[farmId] = Array.from({ length: 5 }, (_, i) => ({
      id: `entry-${farmId}-${i}`,
      farm_id: farmId,
      entry_type: i % 2 === 0 ? 'revenue' : 'expense',
      document_number: `NF-${f}-${i}`,
      issue_date: '2026-08-24',
      description: `Lançamento ${i} da fazenda ${f}`,
      total_amount: (f + 1) * 1000 + i * 10,
      party: { name: `Fornecedor ${f}` },
      items: [{ category_id: `cat-${f}`, quantity: 1, total_amount: 1000 }]
    }));

    farmHerds[farmId] = Array.from({ length: 4 }, (_, i) => ({
      id: `animal-${farmId}-${i}`,
      farm_id: farmId,
      tag_number: `BRINCO-${f}-${i}`,
      category: i === 0 ? 'Touro' : 'Vaca',
      breed: 'Nelore',
      weight_kg: 450 + f * 10,
      birth_date: '2024-01-01',
      status: 'Ativo',
      created_at: new Date().toISOString()
    }));

    farmDocs[farmId] = Array.from({ length: 3 }, (_, i) => ({
      id: `doc-${farmId}-${i}`,
      farm_id: farmId,
      document_type: i === 0 ? 'CAR' : 'GIR',
      document_number: `DOC-${f}-${i}`,
      issued_on: '2026-01-01',
      expires_on: '2027-01-01',
      created_at: new Date().toISOString()
    }));
  }

  // Configure Supabase mock with random network delays between 1ms and 40ms
  const mockSupabase = {
    from(table) {
      return {
        select() {
          return {
            eq(col, farmIdVal) {
              return {
                is() {
                  return {
                    order() {
                      const randomDelay = Math.floor(Math.random() * 35) + 2; // 2ms to 37ms delay
                      return new Promise(resolve => {
                        setTimeout(() => {
                          let data = [];
                          if (table === 'financial_entries') data = farmLedgers[farmIdVal] || [];
                          else if (table === 'animals') data = farmHerds[farmIdVal] || [];
                          else if (table === 'documents') data = farmDocs[farmIdVal] || [];
                          resolve({ data, error: null });
                        }, randomDelay);
                      });
                    }
                  };
                }
              };
            },
            is() {
              return Promise.resolve({ data: [], error: null });
            }
          };
        }
      };
    }
  };

  setSupabaseClient(mockSupabase);

  setState({
    tenant: {
      farms,
      activeFarmId: farms[0].id,
      currentFarm: farms[0]
    },
    finance: {
      categoryIds: {}
    }
  });

  // State Invariant Monitor: Checks state on EVERY mutation to detect any cross-tenant state pollution
  let stateChecks = 0;
  let leakageCount = 0;

  const unsubscribeMonitor = subscribe((currState, prevState, action) => {
    stateChecks++;
    const currentActiveFarm = currState.tenant.activeFarmId;

    if (currentActiveFarm) {
      // Check finance entries
      for (const entry of currState.finance.entries) {
        if (entry.id && !entry.id.includes(currentActiveFarm)) {
          leakageCount++;
          console.error(`[LEAKAGE DETECTED] Action: ${action} | Active Farm: ${currentActiveFarm} | Foreign Entry: ${entry.id}`);
        }
      }
      // Check herd animals
      for (const animal of currState.herd.animals) {
        if (animal.id && !animal.id.includes(currentActiveFarm)) {
          leakageCount++;
          console.error(`[LEAKAGE DETECTED] Action: ${action} | Active Farm: ${currentActiveFarm} | Foreign Animal: ${animal.id}`);
        }
      }
      // Check documents
      for (const doc of currState.documents.records) {
        if (doc.id && !doc.id.includes(currentActiveFarm)) {
          leakageCount++;
          console.error(`[LEAKAGE DETECTED] Action: ${action} | Active Farm: ${currentActiveFarm} | Foreign Doc: ${doc.id}`);
        }
      }
    }
  });

  // Launch 1,000 rapid switches
  const pendingPromises = [];
  let targetFarmId = farms[0].id;

  const startTime = Date.now();
  for (let step = 0; step < NUM_SWITCHES; step++) {
    const farmIndex = step % NUM_FARMS;
    targetFarmId = farms[farmIndex].id;

    // Trigger switch
    const switchPromise = (async (fId) => {
      await switchActiveFarm(fId, false);
      const ledgerP = loadFinancialLedger(fId);
      const herdP = loadHerd(fId);
      const docsP = loadDocuments(fId);
      return Promise.all([ledgerP, herdP, docsP]);
    })(targetFarmId);

    pendingPromises.push(switchPromise);

    // Yield execution occasionally to interleave microtasks
    if (step % 25 === 0) {
      await new Promise(r => setTimeout(r, 1));
    }
  }

  // Await all 1,000 switches and all their child network queries to settle
  await Promise.all(pendingPromises);

  // Allow extra buffer for late timers to complete
  await new Promise(r => setTimeout(r, 60));

  unsubscribeMonitor();
  const duration = Date.now() - startTime;
  const finalState = getState();

  testResults.leakageViolations = leakageCount;

  recordTest(
    'CONCURRENCY',
    `1,000 rapid tenant switches completed in ${duration}ms across ${stateChecks} state transitions`,
    duration > 0
  );

  recordTest(
    'CONCURRENCY',
    `Zero cross-tenant state leakage verified (detected violations: ${leakageCount})`,
    leakageCount === 0
  );

  const finalActiveFarm = finalState.tenant.activeFarmId;
  const expectedFarmId = targetFarmId;

  recordTest(
    'CONCURRENCY',
    `Final state matches last switched active farm (${finalActiveFarm} === ${expectedFarmId})`,
    finalActiveFarm === expectedFarmId
  );

  const finalEntries = finalState.finance.entries;
  const finalAnimals = finalState.herd.animals;
  const finalDocs = finalState.documents.records;

  const entriesConsistent = finalEntries.length === 5 && finalEntries.every(e => e.id.includes(finalActiveFarm));
  const animalsConsistent = finalAnimals.length === 4 && finalAnimals.every(a => a.id.includes(finalActiveFarm));
  const docsConsistent = finalDocs.length === 3 && finalDocs.every(d => d.id.includes(finalActiveFarm));

  recordTest(
    'CONCURRENCY',
    `Active farm state partitions contain only authentic tenant records (Ledger: ${finalEntries.length}, Herd: ${finalAnimals.length}, Docs: ${finalDocs.length})`,
    entriesConsistent && animalsConsistent && docsConsistent
  );
}

// ================================================================================
// HARNESS 2: 10,000 NUMERIC & CURRENCY PARSER FUZZING
// ================================================================================
function runNumericParserFuzzing() {
  console.log('\n--- 2. DATA QUALITY: 10,000 NUMERIC INPUT FUZZING ---');

  const NUM_FUZZ = 10000;
  let fuzzFailures = 0;

  // Fixed deterministic test vectors with explicit oracle expectations
  const deterministicVectors = [
    // Brazilian thousand dots
    { input: '1.250', expected: 1250, isMoeda: false },
    { input: '10.000', expected: 10000, isMoeda: false },
    { input: '100.000', expected: 100000, isMoeda: false },
    { input: '1.500.000', expected: 1500000, isMoeda: false },
    { input: '123.456.789', expected: 123456789, isMoeda: false },
    { input: '-1.250', expected: -1250, isMoeda: false },
    { input: '+1.250', expected: 1250, isMoeda: false },

    // Mixed Brazilian dots and comma decimals
    { input: '1.250,50', expected: 1250.50, isMoeda: false },
    { input: '10.000,00', expected: 10000.00, isMoeda: false },
    { input: '1.500.000,99', expected: 1500000.99, isMoeda: false },
    { input: '-1.250,50', expected: -1250.50, isMoeda: false },
    { input: '45,50', expected: 45.50, isMoeda: false },
    { input: '0,50', expected: 0.50, isMoeda: false },
    { input: '0,00', expected: 0, isMoeda: false },

    // Mixed English commas and dot decimals
    { input: '1,250.50', expected: 1250.50, isMoeda: false },
    { input: '1,500,000.99', expected: 1500000.99, isMoeda: false },
    { input: '45.50', expected: 45.50, isMoeda: false },
    { input: '0.25', expected: 0.25, isMoeda: false },

    // Scientific notation
    { input: '1e3', expected: 1000, isMoeda: false },
    { input: '1.5e3', expected: 1500, isMoeda: false },
    { input: '2.5e-2', expected: 0.025, isMoeda: false },

    // Currency Strings
    { input: 'R$ 1.250', expected: 1250, isMoeda: true },
    { input: 'R$ 15.400,50', expected: 15400.50, isMoeda: true },
    { input: '-R$ 350,00', expected: -350.00, isMoeda: true },
    { input: '(R$ 1.500,00)', expected: -1500.00, isMoeda: true },
    { input: 'R$ 0,00', expected: 0, isMoeda: true },

    // Edge-case & Invalids (must safely evaluate to 0 or valid number without NaN or throws)
    { input: '', expected: 0, isMoeda: false },
    { input: '   ', expected: 0, isMoeda: false },
    { input: null, expected: 0, isMoeda: false },
    { input: undefined, expected: 0, isMoeda: false },
    { input: 'NaN', expected: 0, isMoeda: false },
    { input: 'invalid_characters', expected: 0, isMoeda: false },
    { input: '<script>alert(1)</script>', expected: 0, isMoeda: false }
  ];

  // 1. Verify deterministic vectors
  for (const v of deterministicVectors) {
    const res = v.isMoeda ? parseMoedaBR(v.input) : parseNumeroBR(v.input);
    if (res !== v.expected) {
      fuzzFailures++;
      console.error(`Deterministic mismatch for "${v.input}": expected ${v.expected}, got ${res}`);
    }
  }

  // 2. Dynamic fuzzing up to 10,000 iterations
  const prefixes = ['', 'R$ ', '-R$ ', '+', '-', '  ', '   R$ '];
  const middleValues = [
    '1.250', '2.500', '10.000', '50.000', '100.000', '1.000.000', '1.250.000',
    '45,50', '125,75', '1.234,56', '9.876,54', '0,05', '0,99', '0,00',
    '1,234.56', '50,000.00', '0.50', '100.00',
    '1e4', '2.5e3', '1.2e2',
    '0', '1', '999999999',
    '....', ',,,,', '1.2.3.4.5', 'abc', '123abc456', '!@#$%^&*()', ' ', ''
  ];
  const suffixes = ['', ' ', '   ', ' BRL', ' reais', ' / kg'];

  for (let i = 0; i < NUM_FUZZ; i++) {
    const pre = prefixes[i % prefixes.length];
    const mid = middleValues[(i * 7 + 3) % middleValues.length];
    const suf = suffixes[i % suffixes.length];
    const fuzzInput = `${pre}${mid}${suf}`;

    try {
      const numRes = parseNumeroBR(fuzzInput);
      const moedaRes = parseMoedaBR(fuzzInput);

      if (typeof numRes !== 'number' || isNaN(numRes) || !isFinite(numRes)) {
        fuzzFailures++;
        console.error(`parseNumeroBR yielded invalid number for: "${fuzzInput}" -> ${numRes}`);
      }

      if (typeof moedaRes !== 'number' || isNaN(moedaRes) || !isFinite(moedaRes)) {
        fuzzFailures++;
        console.error(`parseMoedaBR yielded invalid number for: "${fuzzInput}" -> ${moedaRes}`);
      }
    } catch (err) {
      fuzzFailures++;
      console.error(`Parser threw unhandled exception for: "${fuzzInput}" -> ${err.message}`);
    }
  }

  testResults.fuzzErrors = fuzzFailures;

  recordTest(
    'PARSER_FUZZ',
    `10,000 numeric & currency fuzz iterations executed with 0 unhandled exceptions or NaN values (failures: ${fuzzFailures})`,
    fuzzFailures === 0
  );
}

// ================================================================================
// HARNESS 3: 50 VALID & 50 INVALID CPF & CNPJ MODULO 11 VERIFICATION
// ================================================================================
function runFiscalCheckDigitVerification() {
  console.log('\n--- 3. DATA QUALITY: CPF & CNPJ MODULO 11 CHECK DIGIT VERIFICATION ---');

  let cpfFailures = 0;
  let cnpjFailures = 0;

  // Generator: Valid CPF using Modulo 11
  function generateValidCPF(seed) {
    const base = [];
    for (let i = 0; i < 9; i++) {
      base.push((seed * 7 + i * 3 + 1) % 10);
    }
    // Check digit 1
    let sum1 = 0;
    for (let i = 0; i < 9; i++) sum1 += base[i] * (10 - i);
    const rem1 = sum1 % 11;
    const d1 = rem1 < 2 ? 0 : 11 - rem1;
    base.push(d1);

    // Check digit 2
    let sum2 = 0;
    for (let i = 0; i < 10; i++) sum2 += base[i] * (11 - i);
    const rem2 = sum2 % 11;
    const d2 = rem2 < 2 ? 0 : 11 - rem2;
    base.push(d2);

    return base.join('');
  }

  // Generator: Valid CNPJ using Modulo 11
  function generateValidCNPJ(seed) {
    const base = [];
    for (let i = 0; i < 12; i++) {
      base.push((seed * 5 + i * 7 + 2) % 10);
    }
    // Check digit 1
    const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum1 = 0;
    for (let i = 0; i < 12; i++) sum1 += base[i] * w1[i];
    const rem1 = sum1 % 11;
    const d1 = rem1 < 2 ? 0 : 11 - rem1;
    base.push(d1);

    // Check digit 2
    const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum2 = 0;
    for (let i = 0; i < 13; i++) sum2 += base[i] * w2[i];
    const rem2 = sum2 % 11;
    const d2 = rem2 < 2 ? 0 : 11 - rem2;
    base.push(d2);

    return base.join('');
  }

  // 1. Generate & Test 50 Valid CPFs
  const validCPFs = [];
  for (let i = 1; i <= 50; i++) {
    const cpf = generateValidCPF(i);
    validCPFs.push(cpf);
    // Alternate test between raw and formatted
    const toTest = i % 2 === 0
      ? `${cpf.slice(0,3)}.${cpf.slice(3,6)}.${cpf.slice(6,9)}-${cpf.slice(9,11)}`
      : cpf;

    if (!validarCPF(toTest) || !validarDocumento(toTest)) {
      cpfFailures++;
      console.error(`False negative for valid CPF: ${toTest}`);
    }
  }

  // 2. Generate & Test 50 Invalid CPFs
  const invalidCPFs = [];
  // 10 identical digits (00000000000 to 99999999999)
  for (let d = 0; d <= 9; d++) invalidCPFs.push(String(d).repeat(11));
  // 20 off-by-one check digit mutations
  for (let i = 0; i < 20; i++) {
    const baseCpf = validCPFs[i];
    const wrongD2 = (parseInt(baseCpf.charAt(10), 10) + 1) % 10;
    invalidCPFs.push(baseCpf.slice(0, 10) + wrongD2);
  }
  // 10 invalid lengths
  for (let i = 0; i < 10; i++) invalidCPFs.push(validCPFs[i].slice(0, 10));
  // 10 non-numeric / malformed strings
  for (let i = 0; i < 10; i++) invalidCPFs.push(`CPF-INVALID-${i}`);

  for (const badCpf of invalidCPFs) {
    if (validarCPF(badCpf) || (badCpf.length === 11 && validarDocumento(badCpf))) {
      cpfFailures++;
      console.error(`False positive for invalid CPF: ${badCpf}`);
    }
  }

  // 3. Generate & Test 50 Valid CNPJs
  const validCNPJs = [];
  for (let i = 1; i <= 50; i++) {
    const cnpj = generateValidCNPJ(i);
    validCNPJs.push(cnpj);
    const toTest = i % 2 === 0
      ? `${cnpj.slice(0,2)}.${cnpj.slice(2,5)}.${cnpj.slice(5,8)}/${cnpj.slice(8,12)}-${cnpj.slice(12,14)}`
      : cnpj;

    if (!validarCNPJ(toTest) || !validarDocumento(toTest)) {
      cnpjFailures++;
      console.error(`False negative for valid CNPJ: ${toTest}`);
    }
  }

  // 4. Generate & Test 50 Invalid CNPJs
  const invalidCNPJs = [];
  // 10 identical digits
  for (let d = 0; d <= 9; d++) invalidCNPJs.push(String(d).repeat(14));
  // 20 off-by-one check digit mutations
  for (let i = 0; i < 20; i++) {
    const baseCnpj = validCNPJs[i];
    const wrongD2 = (parseInt(baseCnpj.charAt(13), 10) + 1) % 10;
    invalidCNPJs.push(baseCnpj.slice(0, 13) + wrongD2);
  }
  // 10 invalid lengths
  for (let i = 0; i < 10; i++) invalidCNPJs.push(validCNPJs[i].slice(0, 13));
  // 10 non-numeric / malformed strings
  for (let i = 0; i < 10; i++) invalidCNPJs.push(`CNPJ-INVALID-${i}`);

  for (const badCnpj of invalidCNPJs) {
    if (validarCNPJ(badCnpj) || (badCnpj.length === 14 && validarDocumento(badCnpj))) {
      cnpjFailures++;
      console.error(`False positive for invalid CNPJ: ${badCnpj}`);
    }
  }

  testResults.cpfErrors = cpfFailures;
  testResults.cnpjErrors = cnpjFailures;

  recordTest(
    'MODULO11',
    `CPF Modulo 11 check-digit verification: 50/50 valid pass, 50/50 invalid fail (errors: ${cpfFailures})`,
    cpfFailures === 0
  );

  recordTest(
    'MODULO11',
    `CNPJ Modulo 11 check-digit verification: 50/50 valid pass, 50/50 invalid fail (errors: ${cnpjFailures})`,
    cnpjFailures === 0
  );
}

// ================================================================================
// HARNESS 4: BRAZILIAN GEO BOUNDING BOX ON / INSIDE / OUTSIDE VERIFICATION
// ================================================================================
function runGeoBoundingVerification() {
  console.log('\n--- 4. DATA QUALITY: BRAZILIAN GEO BOUNDING BOX VERIFICATION ---');

  let geoFailures = 0;

  // 1. Coordinates strictly inside Brazilian territory
  const insideCoordinates = [
    { name: 'Brasília - DF', lat: -15.7975, lng: -47.8919 },
    { name: 'São Paulo - SP', lat: -23.5505, lng: -46.6333 },
    { name: 'Rio de Janeiro - RJ', lat: -22.9068, lng: -43.1729 },
    { name: 'Belo Horizonte - MG', lat: -19.9167, lng: -43.9345 },
    { name: 'Salvador - BA', lat: -12.9714, lng: -38.5014 },
    { name: 'Fortaleza - CE', lat: -3.7172, lng: -38.5433 },
    { name: 'Manaus - AM', lat: -3.1190, lng: -60.0217 },
    { name: 'Curitiba - PR', lat: -25.4284, lng: -49.2733 },
    { name: 'Recife - PE', lat: -8.0476, lng: -34.8770 },
    { name: 'Porto Alegre - RS', lat: -30.0346, lng: -51.2177 },
    { name: 'Goiânia - GO', lat: -16.6869, lng: -49.2648 },
    { name: 'Belém - PA', lat: -1.4558, lng: -48.4902 },
    { name: 'Palmas - TO', lat: -10.2491, lng: -48.3243 },
    { name: 'Cuiabá - MT', lat: -15.6014, lng: -56.0979 },
    { name: 'Campo Grande - MS', lat: -20.4697, lng: -54.6201 },
    { name: 'Rio Branco - AC', lat: -9.9753, lng: -67.8249 },
    { name: 'Boa Vista - RR', lat: 2.8235, lng: -60.6758 },
    { name: 'Macapá - AP', lat: 0.0355, lng: -51.0705 },
    { name: 'Araguaína - TO', lat: -7.1925, lng: -48.2044 },
    { name: 'Gurupi - TO', lat: -11.7292, lng: -49.0686 }
  ];

  // Add 100 randomized points strictly within interior
  for (let i = 0; i < 100; i++) {
    const lat = -30 + (i % 30); // -30 to 0
    const lng = -70 + (i % 30); // -70 to -40
    insideCoordinates.push({ name: `Interior Point ${i}`, lat, lng });
  }

  for (const pt of insideCoordinates) {
    const res = validarCoordenadasBR(pt.lat, pt.lng);
    if (!res.valid) {
      geoFailures++;
      console.error(`False negative for coordinate inside Brazil: ${pt.name} (${pt.lat}, ${pt.lng}) -> ${res.error}`);
    }
  }

  // 2. Coordinates ON the official Brazilian territorial perimeter
  const borderCoordinates = [
    { name: 'Southern Extreme (Chuí)', lat: BRAZIL_GEO_BOUNDS.MIN_LAT, lng: -53.45 },
    { name: 'Northern Extreme (Monte Caburaí)', lat: BRAZIL_GEO_BOUNDS.MAX_LAT, lng: -60.21 },
    { name: 'Western Extreme (Serra do Divisor)', lat: -7.53, lng: BRAZIL_GEO_BOUNDS.MIN_LNG },
    { name: 'Eastern Extreme (Ponta do Seixas)', lat: -7.15, lng: BRAZIL_GEO_BOUNDS.MAX_LNG },
    { name: 'Corner SW', lat: BRAZIL_GEO_BOUNDS.MIN_LAT, lng: BRAZIL_GEO_BOUNDS.MIN_LNG },
    { name: 'Corner NW', lat: BRAZIL_GEO_BOUNDS.MAX_LAT, lng: BRAZIL_GEO_BOUNDS.MIN_LNG },
    { name: 'Corner SE', lat: BRAZIL_GEO_BOUNDS.MIN_LAT, lng: BRAZIL_GEO_BOUNDS.MAX_LNG },
    { name: 'Corner NE', lat: BRAZIL_GEO_BOUNDS.MAX_LAT, lng: BRAZIL_GEO_BOUNDS.MAX_LNG }
  ];

  for (const pt of borderCoordinates) {
    const res = validarCoordenadasBR(pt.lat, pt.lng);
    if (!res.valid) {
      geoFailures++;
      console.error(`False negative for border coordinate: ${pt.name} (${pt.lat}, ${pt.lng}) -> ${res.error}`);
    }
  }

  // 3. Coordinates OUTSIDE Brazilian territory
  const outsideCoordinates = [
    // Epsilon delta outside bounding box
    { name: 'Just South of Chuí', lat: BRAZIL_GEO_BOUNDS.MIN_LAT - 0.0001, lng: -50.0 },
    { name: 'Just North of Caburaí', lat: BRAZIL_GEO_BOUNDS.MAX_LAT + 0.0001, lng: -50.0 },
    { name: 'Just West of Serra do Divisor', lat: -15.0, lng: BRAZIL_GEO_BOUNDS.MIN_LNG - 0.0001 },
    { name: 'Just East of Ponta do Seixas', lat: -15.0, lng: BRAZIL_GEO_BOUNDS.MAX_LNG + 0.0001 },

    // International landmarks
    { name: 'Buenos Aires - Argentina', lat: -34.6037, lng: -58.3816 }, // South of -33.75
    { name: 'London - UK', lat: 51.5074, lng: -0.1278 },
    { name: 'New York - USA', lat: 40.7128, lng: -74.0060 },
    { name: 'Tokyo - Japan', lat: 35.6762, lng: 139.6503 },
    { name: 'Sydney - Australia', lat: -33.8688, lng: 151.2093 },
    { name: 'North Pole', lat: 90.0, lng: 0.0 },
    { name: 'South Pole', lat: -90.0, lng: 0.0 },
    { name: 'Null Island', lat: 0.0, lng: 0.0 },

    // Malformed / Non-numeric
    { name: 'NaN Latitude', lat: NaN, lng: -50.0 },
    { name: 'Infinity Longitude', lat: -15.0, lng: Infinity },
    { name: 'Null Values', lat: null, lng: null },
    { name: 'Empty Strings', lat: '', lng: '' },
    { name: 'SQL Injection String', lat: '-- DROP TABLE farms', lng: -48.0 },
    { name: 'XSS String', lat: '<script>alert(1)</script>', lng: -48.0 }
  ];

  for (const pt of outsideCoordinates) {
    const res = validarCoordenadasBR(pt.lat, pt.lng);
    if (res.valid) {
      geoFailures++;
      console.error(`False positive for outside/invalid coordinate: ${pt.name} (${pt.lat}, ${pt.lng})`);
    }
  }

  testResults.geoErrors = geoFailures;

  recordTest(
    'GEO_BBOX',
    `Brazilian Geo bounding box verification: inside (${insideCoordinates.length}), on border (${borderCoordinates.length}), outside (${outsideCoordinates.length}) (errors: ${geoFailures})`,
    geoFailures === 0
  );
}

// ================================================================================
// MAIN RUNNER
// ================================================================================
async function runAllChallengerSuites() {
  await runTenantConcurrencyStress();
  runNumericParserFuzzing();
  runFiscalCheckDigitVerification();
  runGeoBoundingVerification();

  console.log('\n================================================================================');
  console.log(`🏁 CHALLENGER 1 SUMMARY: ${testResults.passed}/${testResults.total} TESTS PASSED | ${testResults.failed} FAILED`);
  console.log(`   - Concurrency Leakage Violations: ${testResults.leakageViolations}`);
  console.log(`   - Numeric Parser Fuzz Errors: ${testResults.fuzzErrors}`);
  console.log(`   - Modulo 11 CPF Errors: ${testResults.cpfErrors}`);
  console.log(`   - Modulo 11 CNPJ Errors: ${testResults.cnpjErrors}`);
  console.log(`   - Brazilian Geo BBox Errors: ${testResults.geoErrors}`);
  console.log('================================================================================\n');

  if (testResults.failed > 0) {
    process.exit(1);
  }
}

// Execute harness
runAllChallengerSuites().catch(err => {
  console.error('Fatal execution failure in challenger harness:', err);
  process.exit(1);
});

export { testResults, runAllChallengerSuites };
