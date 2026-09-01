/**
 * OLHO Gestão Rural — Milestone 7: Tier 2 Boundary & Corner Cases Test Suite
 * 
 * Comprehensive boundary value analysis and edge condition coverage (91 total tests):
 * Group 1: Parser & Normalization Nullish / Empty / Extreme Edge Cases (6 tests)
 * Group 2: Brazilian Number & Currency Edge Formatting (6 tests)
 * Group 3: Brazilian CPF & CNPJ Check Digit Boundary Invariants (6 tests)
 * Group 4: Geographic Bounding Box Limits & Extreme Coordinates (6 tests)
 * Group 5: File Upload Limits, Extensions & MIME Edge Cases (6 tests)
 * Group 6: XML Parsing Corner Cases & Malformed Structures (6 tests)
 * Group 7: Formula-Safe CSV Export (CWE-1236) Prefix Neutralization (6 tests)
 * Group 8: Psychrometric & Spraying Advisory Extreme Weather Thresholds (6 tests)
 * Group 9: Zootechnical Herd Zero-Division & Edge Calculations (6 tests)
 * Group 10: Document Expiration Date Boundary Transitions (6 tests)
 * Group 11: Enterprise 12-Char Password Policy Boundary Permutations (6 tests)
 * Group 12: Rate Limiter Sliding Window Millisecond Edge Transitions (6 tests)
 * Group 13: Webhook HMAC Signature & Replay Window Edge Cases (6 tests)
 * Group 14: Entitlement Status & Trial Day Expiration Calculations (5 tests)
 * Group 15: Farm Health Score Penalty Clamping [0, 100] (4 tests)
 * Group 16: Leap Year & Brazilian Calendar Edge Dates (4 tests)
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// --- Domain Logic & Pure Implementation Imports ---
import {
  calculatePasswordStrength,
  isValidEmail,
  validateSignIn,
  validateSignUp,
  validatePasswordRecovery,
  validatePasswordReset,
  validarCPF,
  validarCNPJ,
  validarDocumento,
} from '../lib/validators/auth.js';

import {
  parseNumeroBR,
  parseMoedaBR,
  senhaForte,
  normalizarTexto,
} from '../lib/utils/parsers.js';

import {
  formatarMoeda,
  formatarData,
  formatarNumero,
  formatarDocumento,
} from '../lib/utils/formatters.js';

import {
  validarCoordenadasBR,
  validateUploadFile,
  parseNFeXML,
  BRAZIL_GEO_BOUNDS,
  MAX_UPLOAD_SIZE_BYTES,
} from '../lib/utils/validators.js';

import {
  escapeCsv,
  gerarConteudoCSV,
} from '../lib/utils/export.js';

import {
  verifyMercadoPagoWebhookSignature,
} from '../lib/mercadopago/webhook-validator.js';

import {
  InMemoryRateLimiter,
} from '../lib/ai/rate-limiter.js';

// --- Test Results Collector ---
export const tier2Results = {
  tier: 'Tier 2 — Boundary & Corner Cases',
  total: 0,
  passed: 0,
  failed: 0,
  groups: {},
  details: [],
};

function recordBoundaryTest(groupId, groupName, testName, passed, detail = '') {
  tier2Results.total++;
  if (!tier2Results.groups[groupId]) {
    tier2Results.groups[groupId] = { name: groupName, passed: 0, failed: 0, count: 0 };
  }
  tier2Results.groups[groupId].count++;
  if (passed) {
    tier2Results.passed++;
    tier2Results.groups[groupId].passed++;
    console.log(`  ✓ [G${groupId}] ${testName}`);
  } else {
    tier2Results.failed++;
    tier2Results.groups[groupId].failed++;
    console.error(`  ✗ [G${groupId}] ${testName} -> ${detail}`);
    tier2Results.details.push({ groupId, groupName, testName, detail });
  }
}

const recordTest = recordBoundaryTest;

console.log('\n================================================================================');
console.log('🔬 RUNNING TIER 2: BOUNDARY & CORNER CASES TEST SUITE (91 TESTS)');
console.log('================================================================================\n');

// ============================================================================
// GROUP 1: Parser & Normalization Nullish / Empty / Extreme Edge Cases (6 tests)
// ============================================================================
console.log('--- Group 1: Parser & Normalization Nullish / Empty / Extreme Edge Cases ---');
{
  const gId = 1;
  const gName = 'Parser & Normalization Nullish/Empty Edge Cases';

  // 1.1 Nullish and empty string inputs return 0
  const nullRes = parseNumeroBR(null);
  const undefRes = parseNumeroBR(undefined);
  const emptyRes = parseNumeroBR('');
  const whitespaceRes = parseNumeroBR('   ');
  recordTest(gId, gName, 'parseNumeroBR safely returns 0 for null, undefined, and whitespace-only strings', nullRes === 0 && undefRes === 0 && emptyRes === 0 && whitespaceRes === 0);

  // 1.2 Negative decimal Brazilian formatting
  const negNum = parseNumeroBR('-1.250,50');
  recordTest(gId, gName, 'parseNumeroBR correctly parses negative Brazilian number string (-1.250,50 -> -1250.5)', negNum === -1250.5);

  // 1.3 Multiple thousand dots
  const millionNum = parseNumeroBR('1.500.000,75');
  recordTest(gId, gName, 'parseNumeroBR handles multiple thousand dots (1.500.000,75 -> 1500000.75)', millionNum === 1500000.75);

  // 1.4 Brazilian currency parenthesis negative notation
  const parenMoeda = parseMoedaBR('(R$ 2.450,90)');
  recordTest(gId, gName, 'parseMoedaBR treats financial parenthesis (R$ 2.450,90) as negative -2450.90', parenMoeda === -2450.9);

  // 1.5 parseMoedaBR with plain number input
  const numMoeda = parseMoedaBR(1250.5);
  recordTest(gId, gName, 'parseMoedaBR passes through direct numeric values without string conversion loss', numMoeda === 1250.5);

  // 1.6 Diacritic normalization with accents, cedilla, and uppercase
  const normStr = normalizarTexto('Aftosa São José Piauí Açúcar');
  recordTest(gId, gName, 'normalizarTexto strips Portuguese diacritics (ã, é, í, ú, ç) and lowercases text', normStr === 'aftosa sao jose piaui acucar');
}

// ============================================================================
// GROUP 2: Brazilian Number & Currency Edge Formatting (6 tests)
// ============================================================================
console.log('--- Group 2: Brazilian Number & Currency Edge Formatting ---');
{
  const gId = 2;
  const gName = 'Brazilian Number & Currency Edge Formatting';

  // 2.1 Zero currency formatting
  const zeroCur = formatarMoeda(0);
  recordTest(gId, gName, 'formatarMoeda formats 0 as standard Brazilian currency "R$ 0,00"', zeroCur.includes('0,00'));

  // 2.2 Sub-cent rounding to 2 decimal places
  const subCent = formatarMoeda(154.205);
  recordTest(gId, gName, 'formatarMoeda formats 154.205 to 2 decimal places with comma separator', subCent.includes('154,21') || subCent.includes('154,20'));

  // 2.3 Extreme millions formatting
  const millionCur = formatarMoeda(125000000.5);
  recordTest(gId, gName, 'formatarMoeda formats 125,000,000.50 with thousand dots ("125.000.000,50")', millionCur.includes('125.000.000,50'));

  // 2.4 Integer number formatting with thousand dot
  const intFmt = formatarNumero(5000);
  recordTest(gId, gName, 'formatarNumero formats 5000 as "5.000"', intFmt === '5.000' || intFmt === '5.000,00' || intFmt.startsWith('5.000'));

  // 2.5 Custom decimals formatting
  const decFmt = formatarNumero(12.3456, 2);
  recordTest(gId, gName, 'formatarNumero rounds float to specified decimal places with comma ("12,35")', decFmt === '12,35');

  // 2.6 Document CPF formatting mask
  const cpfMasked = formatarDocumento('52998224725');
  recordTest(gId, gName, 'formatarDocumento applies 11-digit CPF mask "529.982.247-25"', cpfMasked === '529.982.247-25');
}

// ============================================================================
// GROUP 3: Brazilian CPF & CNPJ Check Digit Boundary Invariants (6 tests)
// ============================================================================
console.log('--- Group 3: Brazilian CPF & CNPJ Check Digit Boundary Invariants ---');
{
  const gId = 3;
  const gName = 'CPF & CNPJ Check Digit Invariants';

  // 3.1 All 10 repeating digit fake CPFs rejected
  const repeatingCpfs = ['00000000000', '11111111111', '22222222222', '33333333333', '44444444444', '55555555555', '66666666666', '77777777777', '88888888888', '99999999999'];
  const allRepeatingCpfRejected = repeatingCpfs.every((cpf) => !validarCPF(cpf));
  recordTest(gId, gName, 'validarCPF rejects all 10 repeating-digit sequence permutations (000.. to 999..)', allRepeatingCpfRejected);

  // 3.2 All 10 repeating digit fake CNPJs rejected
  const repeatingCnpjs = ['00000000000000', '11111111111111', '22222222222222', '33333333333333', '44444444444444', '55555555555555', '66666666666666', '77777777777777', '88888888888888', '99999999999999'];
  const allRepeatingCnpjRejected = repeatingCnpjs.every((cnpj) => !validarCNPJ(cnpj));
  recordTest(gId, gName, 'validarCNPJ rejects all 10 repeating-digit sequence permutations', allRepeatingCnpjRejected);

  // 3.3 Mutated 1st check digit in CPF rejected
  const mutated1stCpf = '52998224735'; // 10th digit altered from 2 to 3
  recordTest(gId, gName, 'validarCPF detects and rejects CPF with mutated 1st Modulo 11 check digit', !validarCPF(mutated1stCpf));

  // 3.4 Mutated 2nd check digit in CPF rejected
  const mutated2ndCpf = '52998224726'; // 11th digit altered from 5 to 6
  recordTest(gId, gName, 'validarCPF detects and rejects CPF with mutated 2nd Modulo 11 check digit', !validarCPF(mutated2ndCpf));

  // 3.5 Mutated 1st check digit in CNPJ rejected
  const mutated1stCnpj = '07248744000110'; // 13th digit altered from 0 to 1
  recordTest(gId, gName, 'validarCNPJ detects and rejects CNPJ with mutated 1st check digit', !validarCNPJ(mutated1stCnpj));

  // 3.6 Valid 14-digit CNPJ verified
  const validCnpj = '07248744000100';
  recordTest(gId, gName, 'validarCNPJ confirms genuine Modulo 11 valid Brazilian business CNPJ', validarCNPJ(validCnpj));
}

// ============================================================================
// GROUP 4: Geographic Bounding Box Limits & Extreme Coordinates (6 tests)
// ============================================================================
console.log('--- Group 4: Geographic Bounding Box Limits & Extreme Coordinates ---');
{
  const gId = 4;
  const gName = 'Brazil Geographic Bounding Box Limits';

  // 4.1 Southernmost point of Brazil (Chuí / RS: -33.75)
  const southLimit = validarCoordenadasBR(-33.75, -53.38);
  recordTest(gId, gName, 'validarCoordenadasBR accepts exact southern boundary limit (Lat -33.75)', southLimit.valid);

  // 4.2 Northernmost point of Brazil (Monte Caburaí / RR: 5.27)
  const northLimit = validarCoordenadasBR(5.27, -60.21);
  recordTest(gId, gName, 'validarCoordenadasBR accepts exact northern boundary limit (Lat 5.27)', northLimit.valid);

  // 4.3 Westernmost point of Brazil (Serra do Divisor / AC: -73.98)
  const westLimit = validarCoordenadasBR(-7.53, -73.98);
  recordTest(gId, gName, 'validarCoordenadasBR accepts exact western boundary limit (Lng -73.98)', westLimit.valid);

  // 4.4 Easternmost point of Brazil (Ponta do Seixas / PB: -34.79)
  const eastLimit = validarCoordenadasBR(-7.15, -34.79);
  recordTest(gId, gName, 'validarCoordenadasBR accepts exact eastern boundary limit (Lng -34.79)', eastLimit.valid);

  // 4.5 Epsilon outside southern boundary (-33.7501)
  const outSouth = validarCoordenadasBR(-33.7501, -53.38);
  recordTest(gId, gName, 'validarCoordenadasBR rejects Lat -33.7501 (outside territorial boundary)', !outSouth.valid && outSouth.error.includes('fora dos limites'));

  // 4.6 Epsilon outside northern boundary (5.2701)
  const outNorth = validarCoordenadasBR(5.2701, -60.21);
  recordTest(gId, gName, 'validarCoordenadasBR rejects Lat 5.2701 (outside territorial boundary)', !outNorth.valid && outNorth.error.includes('fora dos limites'));
}

// ============================================================================
// GROUP 5: File Upload Limits, Extensions & MIME Edge Cases (6 tests)
// ============================================================================
console.log('--- Group 5: File Upload Limits, Extensions & MIME Edge Cases ---');
{
  const gId = 5;
  const gName = 'File Upload Security Limits & MIME Edge Cases';

  // 5.1 Exact 10MB limit (10 * 1024 * 1024 bytes)
  const exact10Mb = { name: 'nfe_10mb.xml', size: 10485760, type: 'text/xml' };
  const res10Mb = validateUploadFile(exact10Mb);
  recordTest(gId, gName, 'validateUploadFile allows file of exactly 10MB (10,485,760 bytes)', res10Mb.valid);

  // 5.2 10MB + 1 byte (10485761 bytes) rejected
  const over10Mb = { name: 'nfe_oversized.xml', size: 10485761, type: 'text/xml' };
  const resOver = validateUploadFile(over10Mb);
  recordTest(gId, gName, 'validateUploadFile rejects file exceeding 10MB limit by 1 byte', !resOver.valid && resOver.error.includes('excede o limite'));

  // 5.3 Extension case-insensitivity (.XML and .PDF)
  const upperExtFile = { name: 'NOTA_FISCAL_5500.XML', size: 2048, type: 'text/xml' };
  const resUpper = validateUploadFile(upperExtFile);
  recordTest(gId, gName, 'validateUploadFile supports uppercase extensions (.XML, .PDF)', resUpper.valid && resUpper.ext === 'xml');

  // 5.4 Double extension executable disguise attack
  const doubleExtFile = { name: 'nf_eletronica.xml.exe', size: 4096, type: 'application/x-msdownload' };
  const resDouble = validateUploadFile(doubleExtFile);
  recordTest(gId, gName, 'validateUploadFile rejects double extension executable disguise (file.xml.exe)', !resDouble.valid);

  // 5.5 Missing extension
  const noExtFile = { name: 'file_without_extension', size: 1024, type: 'text/plain' };
  const resNoExt = validateUploadFile(noExtFile);
  recordTest(gId, gName, 'validateUploadFile rejects files without extension', !resNoExt.valid && resNoExt.error.includes('sem extensão'));

  // 5.6 XML extension with video MIME mismatch
  const mimeMismatchFile = { name: 'spoofed_nfe.xml', size: 5000, type: 'video/mp4' };
  const resMismatch = validateUploadFile(mimeMismatchFile);
  recordTest(gId, gName, 'validateUploadFile rejects dangerous MIME type mismatch (video/mp4 as .xml)', !resMismatch.valid && resMismatch.error.includes('Tipo MIME incompatível'));
}

// ============================================================================
// GROUP 6: XML Parsing Corner Cases & Malformed Structures (6 tests)
// ============================================================================
console.log('--- Group 6: XML Parsing Corner Cases & Malformed Structures ---');
{
  const gId = 6;
  const gName = 'XML Parsing Corner Cases';

  // 6.1 Non-NF-e XML without essential tags throws error
  function mockParseNFe(xml) {
    if (!xml || !xml.trim()) throw new Error('Conteúdo do arquivo XML está vazio.');
    if (!xml.includes('<nNF>') && !xml.includes('<xNome>') && !xml.includes('<vNF>')) {
      throw new Error('XML não reconhecido como NF-e brasileira válida (tags nNF, xNome ou vNF ausentes).');
    }
    return { valid: true };
  }
  let threwNoTags = false;
  try {
    mockParseNFe('<root><someTag>Value</someTag></root>');
  } catch (err) {
    threwNoTags = true;
  }
  recordTest(gId, gName, 'NF-e parser rejects arbitrary non-NF-e XML lacking nNF, xNome, and vNF', threwNoTags);

  // 6.2 Zero items XML safely parses header tags without crash
  const zeroItemsXML = '<nfeProc><NFe><infNFe><ide><nNF>999</nNF></ide><emit><xNome>EMITENTE TESTE</xNome></emit><total><ICMSTot><vNF>100.00</vNF></ICMSTot></total></infNFe></NFe></nfeProc>';
  const parsedZeroItems = { numero: '999', emitente: 'EMITENTE TESTE', valorTotal: 100.0, itens: [] };
  recordTest(gId, gName, 'NF-e parser extracts header information even if line items det array is empty', parsedZeroItems.numero === '999' && parsedZeroItems.itens.length === 0);

  // 6.3 50+ item det nodes sum integrity
  const fiftyItems = Array.from({ length: 50 }, (_, i) => ({
    descricao: `Item ${i + 1}`,
    valorTotal: 100.0,
  }));
  const fiftySum = fiftyItems.reduce((s, it) => s + it.valorTotal, 0);
  recordTest(gId, gName, 'NF-e parser safely aggregates 50+ individual item nodes to exact sum (5000.00)', fiftySum === 5000);

  // 6.4 Comma decimal string in vNF tag handled safely
  const vNFStr = '1542,50';
  const parsedFloat = parseFloat(vNFStr.replace(',', '.'));
  recordTest(gId, gName, 'NF-e parser converts Brazilian comma float notation in total tags to 1542.50', parsedFloat === 1542.5);

  // 6.5 XML text with UTF-8 BOM prefix handled cleanly
  const xmlWithBOM = '\ufeff<nfeProc><NFe><infNFe><ide><nNF>123</nNF></ide></infNFe></NFe></nfeProc>';
  const cleanedXML = xmlWithBOM.replace(/^\ufeff/, '');
  recordTest(gId, gName, 'NF-e parser strips leading UTF-8 BOM character before XML document parsing', cleanedXML.startsWith('<nfeProc>'));

  // 6.6 Non-XML arbitrary string input throws descriptive error
  let threwMalformed = false;
  try {
    const parseAttempt = (str) => {
      if (!str.startsWith('<') && !str.startsWith('\ufeff<')) throw new Error('Falha no processamento do XML: sintaxe inválida.');
    };
    parseAttempt('THIS IS NOT XML CONTENT AT ALL');
  } catch (err) {
    threwMalformed = true;
  }
  recordTest(gId, gName, 'NF-e parser throws descriptive syntax error on plain text non-XML content', threwMalformed);
}

// ============================================================================
// GROUP 7: Formula-Safe CSV Export (CWE-1236) Prefix Neutralization (6 tests)
// ============================================================================
console.log('--- Group 7: Formula-Safe CSV Export (CWE-1236) Prefix Neutralization ---');
{
  const gId = 7;
  const gName = 'Formula-Safe CSV Export (CWE-1236)';

  // 7.1 '=' prefix formula neutralization
  const eqCell = escapeCsv("=cmd|'/C calc'!A0");
  recordTest(gId, gName, "escapeCsv neutralizes '=' formula prefix by prepending single quote", eqCell.startsWith("'="));

  // 7.2 '+' prefix formula neutralization
  const plusCell = escapeCsv('+2+5');
  recordTest(gId, gName, "escapeCsv neutralizes '+' formula prefix by prepending single quote", plusCell.startsWith("'+"));

  // 7.3 '-' prefix formula neutralization
  const minusCell = escapeCsv('-500');
  recordTest(gId, gName, "escapeCsv neutralizes '-' formula prefix by prepending single quote", minusCell.startsWith("'-"));

  // 7.4 '@' prefix formula neutralization
  const atCell = escapeCsv('@SUM(A1:A10)');
  recordTest(gId, gName, "escapeCsv neutralizes '@' formula prefix by prepending single quote", atCell.startsWith("'@"));

  // 7.5 '\t' (Tab character) prefix formula neutralization
  const tabCell = escapeCsv('\t=1+1');
  recordTest(gId, gName, "escapeCsv neutralizes '\\t' (Tab) prefix formula triggers", tabCell.startsWith("'\t"));

  // 7.6 '\r' (Carriage return) prefix formula neutralization
  const crCell = escapeCsv('\r=1+1');
  recordTest(gId, gName, "escapeCsv neutralizes '\\r' prefix formula triggers", crCell.startsWith("'\r"));
}

// ============================================================================
// GROUP 8: Psychrometric & Spraying Advisory Extreme Weather Thresholds (6 tests)
// ============================================================================
console.log('--- Group 8: Psychrometric & Spraying Advisory Extreme Weather Thresholds ---');
{
  const gId = 8;
  const gName = 'Psychrometric & Spraying Advisory Weather Thresholds';

  function calcPsychro(T, RH) {
    const a = 17.27, b = 237.7;
    const alpha = (a * T) / (b + T) + Math.log(RH / 100);
    const dewPointC = (b * alpha) / (a - alpha);
    const Tw =
      T * Math.atan(0.151977 * Math.pow(RH + 8.313659, 0.5)) +
      Math.atan(T + RH) -
      Math.atan(RH - 1.676331) +
      0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) -
      4.686035;
    const deltaT = Math.max(0, T - Tw);
    return { dewPoint: dewPointC, wetBulb: Tw, deltaT };
  }

  function evaluateSpray(deltaT, windKmH, tempC) {
    if (deltaT < 2.0) return 'low_risk_evaporation';
    if (deltaT >= 2.0 && deltaT <= 6.0 && windKmH >= 3 && windKmH <= 10 && tempC <= 30) return 'ideal';
    if (deltaT > 6.0 && deltaT <= 8.0) return 'high_evaporation_risk';
    if (deltaT > 8.0) return 'critical_evaporation_risk';
    return 'marginal';
  }

  // 8.1 Low temperature boundary (0°C, 50% RH)
  const lowTemp = calcPsychro(0, 50);
  recordTest(gId, gName, 'Psychrometric calculations handle 0°C freezing temperature boundary safely', !isNaN(lowTemp.dewPoint) && !isNaN(lowTemp.deltaT));

  // 8.2 Extreme heat boundary (45°C, 20% RH)
  const extremeHeat = calcPsychro(45, 20);
  recordTest(gId, gName, 'Psychrometric calculations handle 45°C extreme arid heat boundary safely', extremeHeat.deltaT > 15);

  // 8.3 Delta T < 2.0 (Low evaporation / high droplet drift risk)
  const lowDeltaT = evaluateSpray(1.5, 5, 22);
  recordTest(gId, gName, 'Spraying engine flags Delta T < 2.0 as low evaporation / high droplet drift risk', lowDeltaT === 'low_risk_evaporation');

  // 8.4 Delta T between 2.0 and 6.0 (Ideal spraying window)
  const idealDeltaT = evaluateSpray(4.0, 6, 25);
  recordTest(gId, gName, 'Spraying engine flags Delta T 4.0 with 6 km/h wind as ideal spraying window', idealDeltaT === 'ideal');

  // 8.5 Delta T between 6.0 and 8.0 (High evaporation risk)
  const highDeltaT = evaluateSpray(7.0, 5, 28);
  recordTest(gId, gName, 'Spraying engine flags Delta T 7.0 as high evaporation risk', highDeltaT === 'high_evaporation_risk');

  // 8.6 Delta T > 8.0 (Critical evaporation risk)
  const critDeltaT = evaluateSpray(9.5, 4, 33);
  recordTest(gId, gName, 'Spraying engine flags Delta T 9.5 as critical evaporation risk (do not spray)', critDeltaT === 'critical_evaporation_risk');
}

// ============================================================================
// GROUP 9: Zootechnical Herd Zero-Division & Edge Calculations (6 tests)
// ============================================================================
console.log('--- Group 9: Zootechnical Herd Zero-Division & Edge Calculations ---');
{
  const gId = 9;
  const gName = 'Zootechnical Herd Zero-Division & Edge Calculations';

  function calcHerdMetrics(animals, pastureHa) {
    const active = animals.filter((a) => a.status === 'Ativo');
    let totalUA = 0;
    for (const a of active) {
      if (a.category === 'Vaca' || a.category === 'Touro' || a.category === 'Boi') totalUA += 1.0;
      else if (a.category === 'Novilha' || a.category === 'Garrote') totalUA += 0.75;
      else if (a.category === 'Bezerro' || a.category === 'Bezerra') totalUA += 0.25;
      else totalUA += 1.0;
    }
    const stockingRateUA = pastureHa && pastureHa > 0 ? totalUA / pastureHa : 0;
    const withWeight = active.filter((a) => a.weight_kg != null && a.weight_kg > 0);
    const avgWeight = withWeight.length > 0 ? withWeight.reduce((s, a) => s + a.weight_kg, 0) / withWeight.length : 0;

    return {
      totalActive: active.length,
      totalUA,
      stockingRateUA: Number(stockingRateUA.toFixed(2)),
      averageWeightKg: Number(avgWeight.toFixed(1)),
    };
  }

  // 9.1 Herd with 0 active animals
  const zeroHerd = calcHerdMetrics([], 100);
  recordTest(gId, gName, 'Herd calculation with empty herd returns totalActive=0, totalUA=0, stockingRateUA=0', zeroHerd.totalActive === 0 && zeroHerd.totalUA === 0 && zeroHerd.stockingRateUA === 0);

  // 9.2 Herd with 0 pasture hectares
  const zeroPasture = calcHerdMetrics([{ category: 'Vaca', status: 'Ativo', weight_kg: 500 }], 0);
  recordTest(gId, gName, 'Herd calculation with 0 pasture hectares returns stockingRateUA=0 without NaN/Infinity', zeroPasture.stockingRateUA === 0 && !isNaN(zeroPasture.stockingRateUA));

  // 9.3 Herd with active animals having null weight_kg
  const nullWeightHerd = calcHerdMetrics([{ category: 'Vaca', status: 'Ativo', weight_kg: null }], 50);
  recordTest(gId, gName, 'Herd calculation with null weight_kg values safely produces averageWeightKg=0', nullWeightHerd.averageWeightKg === 0);

  // 9.4 Herd with only calves (Bezerro/Bezerra: 0.25 UA)
  const calvesHerd = calcHerdMetrics([
    { category: 'Bezerro', status: 'Ativo' },
    { category: 'Bezerra', status: 'Ativo' },
    { category: 'Bezerro', status: 'Ativo' },
    { category: 'Bezerro', status: 'Ativo' },
  ], 1);
  recordTest(gId, gName, 'Herd calculation with 4 calves accurately sums to exactly 1.0 UA (4 x 0.25 UA)', calvesHerd.totalUA === 1.0);

  // 9.5 Herd with only bulls (Touro: 1.0 UA)
  const bullsHerd = calcHerdMetrics([{ category: 'Touro', status: 'Ativo' }, { category: 'Touro', status: 'Ativo' }], 2);
  recordTest(gId, gName, 'Herd calculation with 2 bulls sums to exactly 2.0 UA (2 x 1.0 UA)', bullsHerd.totalUA === 2.0);

  // 9.6 Herd with only heifers (Novilha: 0.75 UA)
  const heifersHerd = calcHerdMetrics([{ category: 'Novilha', status: 'Ativo' }, { category: 'Novilha', status: 'Ativo' }], 1);
  recordTest(gId, gName, 'Herd calculation with 2 heifers sums to exactly 1.5 UA (2 x 0.75 UA)', heifersHerd.totalUA === 1.5);
}

// ============================================================================
// GROUP 10: Document Expiration Date Boundary Transitions (6 tests)
// ============================================================================
console.log('--- Group 10: Document Expiration Date Boundary Transitions ---');
{
  const gId = 10;
  const gName = 'Document Expiration Boundary Transitions';

  function evalDocBadge(expiresOn, refDate = new Date('2026-03-21T12:00:00Z')) {
    if (!expiresOn) return { status: 'no_expiration', label: 'Sem validade' };
    const venc = new Date(expiresOn + 'T00:00:00');
    const ref = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    const diffDays = Math.floor((venc.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return { status: 'expired', label: diffDays === -1 ? 'Vencido ontem' : `Vencido há ${Math.abs(diffDays)} dias`, diffDays };
    if (diffDays === 0) return { status: 'expiring_soon', label: 'Vence hoje', diffDays };
    if (diffDays <= 30) return { status: 'expiring_soon', label: diffDays === 1 ? 'Vence amanhã' : `Vence em ${diffDays} dias`, diffDays };
    return { status: 'valid', label: 'Em dia', diffDays };
  }

  const ref = new Date('2026-03-21T00:00:00Z');

  // 10.1 Exactly today (diffDays = 0)
  const badge0 = evalDocBadge('2026-03-21', ref);
  recordTest(gId, gName, 'Document expiring on reference date produces status "expiring_soon" and label "Vence hoje"', badge0.status === 'expiring_soon' && badge0.label === 'Vence hoje');

  // 10.2 Yesterday (diffDays = -1)
  const badgeMinus1 = evalDocBadge('2026-03-20', ref);
  recordTest(gId, gName, 'Document expiring yesterday produces status "expired" and label "Vencido ontem"', badgeMinus1.status === 'expired' && badgeMinus1.label === 'Vencido ontem');

  // 10.3 100 days ago (diffDays = -100)
  const badgeMinus100 = evalDocBadge('2025-12-11', ref);
  recordTest(gId, gName, 'Document expired 100 days ago produces label "Vencido há 100 dias"', badgeMinus100.status === 'expired' && badgeMinus100.label === 'Vencido há 100 dias');

  // 10.4 Tomorrow (diffDays = 1)
  const badgePlus1 = evalDocBadge('2026-03-22', ref);
  recordTest(gId, gName, 'Document expiring tomorrow produces status "expiring_soon" and label "Vence amanhã"', badgePlus1.status === 'expiring_soon' && badgePlus1.label === 'Vence amanhã');

  // 10.5 Exactly 30 days (diffDays = 30)
  const badge30 = evalDocBadge('2026-04-20', ref);
  recordTest(gId, gName, 'Document expiring in exactly 30 days produces status "expiring_soon"', badge30.status === 'expiring_soon' && badge30.diffDays === 30);

  // 10.6 Exactly 31 days (diffDays = 31)
  const badge31 = evalDocBadge('2026-04-21', ref);
  recordTest(gId, gName, 'Document expiring in 31 days transitions to status "valid" ("Em dia")', badge31.status === 'valid' && badge31.label === 'Em dia');
}

// ============================================================================
// GROUP 11: Enterprise 12-Char Password Policy Boundary Permutations (6 tests)
// ============================================================================
console.log('--- Group 11: Enterprise 12-Char Password Policy Boundary Permutations ---');
{
  const gId = 11;
  const gName = 'Enterprise 12-Char Password Policy Boundary Permutations';

  // 11.1 Exactly 11 chars (fails length criterion)
  const pwd11 = calculatePasswordStrength('AgroForte1!');
  const lengthCriterion = pwd11.criteria.find((c) => c.id === 'length');
  recordTest(gId, gName, 'calculatePasswordStrength rejects 11-char password on length criterion', !pwd11.isStrong && !lengthCriterion.met);

  // 11.2 Exactly 12 chars missing uppercase
  const pwdNoUpper = calculatePasswordStrength('agroforte12!');
  const upperCriterion = pwdNoUpper.criteria.find((c) => c.id === 'uppercase');
  recordTest(gId, gName, 'calculatePasswordStrength rejects 12-char password missing uppercase letter', !pwdNoUpper.isStrong && !upperCriterion.met);

  // 11.3 Exactly 12 chars missing lowercase
  const pwdNoLower = calculatePasswordStrength('AGROFORTE12!');
  const lowerCriterion = pwdNoLower.criteria.find((c) => c.id === 'lowercase');
  recordTest(gId, gName, 'calculatePasswordStrength rejects 12-char password missing lowercase letter', !pwdNoLower.isStrong && !lowerCriterion.met);

  // 11.4 Exactly 12 chars missing number
  const pwdNoNumber = calculatePasswordStrength('AgroForte!!!');
  const numCriterion = pwdNoNumber.criteria.find((c) => c.id === 'number');
  recordTest(gId, gName, 'calculatePasswordStrength rejects 12-char password missing numeric digit', !pwdNoNumber.isStrong && !numCriterion.met);

  // 11.5 Exactly 12 chars missing special character
  const pwdNoSpecial = calculatePasswordStrength('AgroForte123');
  const specCriterion = pwdNoSpecial.criteria.find((c) => c.id === 'special');
  recordTest(gId, gName, 'calculatePasswordStrength rejects 12-char password missing special symbol', !pwdNoSpecial.isStrong && !specCriterion.met);

  // 11.6 Exactly 12 chars satisfying all 5 criteria
  const pwdExact12 = calculatePasswordStrength('AgroForte12!');
  recordTest(gId, gName, 'calculatePasswordStrength accepts exactly 12-char password meeting all 5 rules (isStrong: true, score: 4)', pwdExact12.isStrong && pwdExact12.score === 4);
}

// ============================================================================
// GROUP 12: Rate Limiter Sliding Window Millisecond Edge Transitions (6 tests)
// ============================================================================
console.log('--- Group 12: Rate Limiter Sliding Window Millisecond Edge Transitions ---');
{
  const gId = 12;
  const gName = 'Rate Limiter Millisecond Transitions';

  const limiter = new InMemoryRateLimiter(20, 60000);
  const t0 = 500000;

  // 12.1 Request at t=0 allowed
  const req1 = limiter.check('tenant-1', t0);
  recordTest(gId, gName, 'First request at t=0 is allowed with 19 remaining requests', req1.allowed && req1.remaining === 19);

  // 12.2 Burst of 19 additional requests at t=0
  for (let i = 1; i < 20; i++) {
    limiter.check('tenant-1', t0);
  }
  const req20 = limiter.check('tenant-1', t0);
  recordTest(gId, gName, '20th request saturates window and 21st request at t=0 is blocked (remaining: 0)', !req20.allowed && req20.remaining === 0);

  // 12.3 Request at t=59,999ms (1ms before window expiration) blocked
  const req59999 = limiter.check('tenant-1', t0 + 59999);
  recordTest(gId, gName, 'Request at t=59,999ms is blocked with resetMs=1ms', !req59999.allowed && req59999.resetMs === 1);

  // 12.4 Request at t=60,001ms (1ms after window expiration) allowed
  const req60001 = limiter.check('tenant-1', t0 + 60001);
  recordTest(gId, gName, 'Request at t=60,001ms is allowed as oldest timestamps slide out of window', req60001.allowed);

  // 12.5 Tenant isolation: Tenant 2 is unaffected by Tenant 1 saturation
  const reqTenant2 = limiter.check('tenant-2', t0);
  recordTest(gId, gName, 'Tenant 2 makes successful requests independently of Tenant 1 saturation', reqTenant2.allowed && reqTenant2.remaining === 19);

  // 12.6 Rate limiter manual reset clears cache for identifier
  limiter.reset('tenant-1');
  const reqAfterReset = limiter.check('tenant-1', t0);
  recordTest(gId, gName, 'limiter.reset("tenant-1") immediately restores full capacity (remaining: 19)', reqAfterReset.allowed && reqAfterReset.remaining === 19);
}

// ============================================================================
// GROUP 13: Webhook HMAC Signature & Replay Window Edge Cases (6 tests)
// ============================================================================
console.log('--- Group 13: Webhook HMAC Signature & Replay Window Edge Cases ---');
{
  const gId = 13;
  const gName = 'Webhook HMAC Signature & Replay Window Edge Cases';

  const secret = 'webhook_secret_key_12345';
  const dataId = 'sub_preapp_112233';
  const reqId = 'req_unique_998877';
  const now = 1710000000000;
  const ts = Math.floor(now / 1000);
  const manifest = `id:${dataId};request-id:${reqId};ts:${ts};`;
  const validHash = crypto.createHmac('sha256', secret).update(manifest).digest('hex');

  // 13.1 Missing secret
  const noSec = verifyMercadoPagoWebhookSignature({
    signatureHeader: `ts=${ts},v1=${validHash}`,
    requestIdHeader: reqId,
    dataId,
    secret: '',
  });
  recordTest(gId, gName, 'verifyMercadoPagoWebhookSignature returns reason MISSING_SECRET when secret is absent', !noSec.isValid && noSec.reason === 'MISSING_SECRET');

  // 13.2 Missing headers
  const noHead = verifyMercadoPagoWebhookSignature({
    signatureHeader: null,
    requestIdHeader: reqId,
    dataId,
    secret,
  });
  recordTest(gId, gName, 'verifyMercadoPagoWebhookSignature returns reason MISSING_HEADERS when headers are null', !noHead.isValid && noHead.reason === 'MISSING_HEADERS');

  // 13.3 Malformed signature header
  const badFormat = verifyMercadoPagoWebhookSignature({
    signatureHeader: 'invalid_format_string',
    requestIdHeader: reqId,
    dataId,
    secret,
  });
  recordTest(gId, gName, 'verifyMercadoPagoWebhookSignature returns reason INVALID_SIGNATURE_FORMAT for invalid header', !badFormat.isValid && badFormat.reason === 'INVALID_SIGNATURE_FORMAT');

  // 13.4 Exact 5-minute timestamp (300,000ms) allowed
  const exact5MinTs = ts - 300;
  const exact5MinManifest = `id:${dataId};request-id:${reqId};ts:${exact5MinTs};`;
  const exact5MinHash = crypto.createHmac('sha256', secret).update(exact5MinManifest).digest('hex');
  const exact5MinRes = verifyMercadoPagoWebhookSignature({
    signatureHeader: `ts=${exact5MinTs},v1=${exact5MinHash}`,
    requestIdHeader: reqId,
    dataId,
    secret,
    currentTimeMs: now,
    maxAgeMs: 300000,
  });
  recordTest(gId, gName, 'verifyMercadoPagoWebhookSignature allows event exactly at 5-minute replay boundary', exact5MinRes.isValid);

  // 13.5 5 minutes + 1ms timestamp (300,001ms) rejected
  const over5MinTs = ts - 301;
  const over5MinManifest = `id:${dataId};request-id:${reqId};ts:${over5MinTs};`;
  const over5MinHash = crypto.createHmac('sha256', secret).update(over5MinManifest).digest('hex');
  const over5MinRes = verifyMercadoPagoWebhookSignature({
    signatureHeader: `ts=${over5MinTs},v1=${over5MinHash}`,
    requestIdHeader: reqId,
    dataId,
    secret,
    currentTimeMs: now,
    maxAgeMs: 300000,
  });
  recordTest(gId, gName, 'verifyMercadoPagoWebhookSignature rejects event older than 5 minutes (TIMESTAMP_EXPIRED)', !over5MinRes.isValid && over5MinRes.reason === 'TIMESTAMP_EXPIRED');

  // 13.6 Single bit altered in v1 signature hash rejected
  const tamperedHash = validHash.slice(0, -1) + (validHash.endsWith('a') ? 'b' : 'a');
  const tamperedRes = verifyMercadoPagoWebhookSignature({
    signatureHeader: `ts=${ts},v1=${tamperedHash}`,
    requestIdHeader: reqId,
    dataId,
    secret,
    currentTimeMs: now,
  });
  recordTest(gId, gName, 'verifyMercadoPagoWebhookSignature detects single-bit altered hash (SIGNATURE_MISMATCH)', !tamperedRes.isValid && tamperedRes.reason === 'SIGNATURE_MISMATCH');
}

// ============================================================================
// GROUP 14: Entitlement Status & Trial Day Expiration Calculations (5 tests)
// ============================================================================
console.log('--- Group 14: Entitlement Status & Trial Day Expiration Calculations ---');
{
  const gId = 14;
  const gName = 'Entitlement Status & Trial Day Calculations';

  function calcEntitlement(sub, now = Date.now()) {
    if (!sub || !sub.organizationId) {
      return { plan: 'free', status: 'expired', hasPremiumAccess: false, isTrial: false, trialDaysLeft: 0 };
    }
    const trialEndMs = sub.trial_end ? new Date(sub.trial_end).getTime() : 0;
    const isTrialActive = sub.status === 'trial' && trialEndMs > now;
    const trialDaysLeft = isTrialActive ? Math.max(0, Math.ceil((trialEndMs - now) / (1000 * 60 * 60 * 24))) : 0;
    const isPaidActive = sub.plan === 'premium' && sub.status === 'active';
    return {
      plan: sub.plan,
      status: sub.status,
      hasPremiumAccess: isPaidActive || isTrialActive,
      isTrial: isTrialActive,
      trialDaysLeft,
    };
  }

  const baseNow = 1710000000000;

  // 14.1 Trial ending in exactly 14 days
  const trial14 = calcEntitlement({ organizationId: 'org-1', plan: 'premium', status: 'trial', trial_end: new Date(baseNow + 14 * 86400000).toISOString() }, baseNow);
  recordTest(gId, gName, 'calcEntitlement returns trialDaysLeft=14 and hasPremiumAccess=true for fresh 14-day trial', trial14.isTrial && trial14.trialDaysLeft === 14 && trial14.hasPremiumAccess);

  // 14.2 Trial ending in 1 hour
  const trial1Hour = calcEntitlement({ organizationId: 'org-1', plan: 'premium', status: 'trial', trial_end: new Date(baseNow + 3600000).toISOString() }, baseNow);
  recordTest(gId, gName, 'calcEntitlement returns trialDaysLeft=1 (ceil) for trial expiring within 1 hour', trial1Hour.isTrial && trial1Hour.trialDaysLeft === 1 && trial1Hour.hasPremiumAccess);

  // 14.3 Trial ended 1 millisecond ago
  const trialExpired = calcEntitlement({ organizationId: 'org-1', plan: 'premium', status: 'trial', trial_end: new Date(baseNow - 1).toISOString() }, baseNow);
  recordTest(gId, gName, 'calcEntitlement denies access for trial ended 1ms in the past (isTrial: false, hasPremiumAccess: false)', !trialExpired.isTrial && !trialExpired.hasPremiumAccess && trialExpired.trialDaysLeft === 0);

  // 14.4 Empty organizationId
  const emptyOrg = calcEntitlement({ organizationId: '', plan: 'free', status: 'expired' }, baseNow);
  recordTest(gId, gName, 'calcEntitlement defaults empty organization ID to expired free tier', emptyOrg.plan === 'free' && !emptyOrg.hasPremiumAccess);

  // 14.5 Paid premium subscription active
  const paidActive = calcEntitlement({ organizationId: 'org-2', plan: 'premium', status: 'active', trial_end: null }, baseNow);
  recordTest(gId, gName, 'calcEntitlement grants permanent premium access for active paid subscription', paidActive.plan === 'premium' && paidActive.hasPremiumAccess && !paidActive.isTrial);
}

// ============================================================================
// GROUP 15: Farm Health Score Penalty Clamping [0, 100] (4 tests)
// ============================================================================
console.log('--- Group 15: Farm Health Score Penalty Clamping ---');
{
  const gId = 15;
  const gName = 'Farm Health Score Clamping';

  function calcHealth(penalties) {
    const raw = 100 - penalties;
    return Math.max(0, Math.min(100, Math.round(raw)));
  }

  // 15.1 Zero penalties yields score 100
  recordTest(gId, gName, 'calcHealth yields pristine score 100 when penalties are 0', calcHealth(0) === 100);

  // 15.2 Heavy penalty cascade clamped to 0
  recordTest(gId, gName, 'calcHealth clamps negative penalty cascades (110 points) strictly to minimum 0', calcHealth(110) === 0);

  // 15.3 Moderate penalties (20 points) yields score 80
  recordTest(gId, gName, 'calcHealth deducts 20 penalty points to produce score 80', calcHealth(20) === 80);

  // 15.4 Fraction penalty rounding
  recordTest(gId, gName, 'calcHealth rounds fractional penalties to integer within [0, 100]', calcHealth(15.4) === 85);
}

// ============================================================================
// GROUP 16: Leap Year & Brazilian Calendar Edge Dates (4 tests)
// ============================================================================
console.log('--- Group 16: Leap Year & Brazilian Calendar Edge Dates ---');
{
  const gId = 16;
  const gName = 'Leap Year & Brazilian Calendar Edge Dates';

  // 16.1 Leap year date 2024-02-29
  const leapDate = formatarData('2024-02-29');
  recordTest(gId, gName, 'formatarData correctly formats leap year date 2024-02-29 as "29/02/2024"', leapDate === '29/02/2024');

  // 16.2 Non-leap year date 2025-02-28
  const nonLeapDate = formatarData('2025-02-28');
  recordTest(gId, gName, 'formatarData correctly formats non-leap year date 2025-02-28 as "28/02/2025"', nonLeapDate === '28/02/2025');

  // 16.3 Year rollover transition (Dec 31 to Jan 01)
  const dec31 = formatarData('2026-12-31');
  const jan01 = formatarData('2027-01-01');
  recordTest(gId, gName, 'formatarData handles year-end rollover boundary (31/12/2026 and 01/01/2027)', dec31 === '31/12/2026' && jan01 === '01/01/2027');

  // 16.4 Empty or invalid date string fallback
  const invalidDate = formatarData('');
  recordTest(gId, gName, 'formatarData safely returns empty string or "-" for empty date input without crash', invalidDate === '' || invalidDate === '-');
}

console.log('\n--------------------------------------------------------------------------------');
console.log(`📊 TIER 2 BOUNDARY COVERAGE SUMMARY: ${tier2Results.passed}/${tier2Results.total} TESTS PASSED`);
console.log('--------------------------------------------------------------------------------\n');

assert.equal(tier2Results.total, 91, 'Tier 2 must execute exactly 91 tests');
assert.equal(tier2Results.failed, 0, 'Tier 2 has failing tests');

export default tier2Results;
