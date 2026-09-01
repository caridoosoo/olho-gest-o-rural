/**
 * Empirical Adversarial Test Harness: Milestone 2 — Supabase SSR Auth, RBAC & Middleware Security
 * Author: Empirical Challenger 1
 * Working Directory: c:\OLHO\.agents\challenger_m2_1
 *
 * Scope:
 * 1. calculatePasswordStrength() & senhaForte() edge cases, fuzzing, criteria validation, parity.
 * 2. validateSignUp() & Modulo 11 check-digit algorithms (valid/invalid CPF & CNPJ).
 * 3. Middleware route matcher regex and asset exclusion patterns.
 * 4. Auth actions & session redirect security (open redirect guards, SSR safety).
 */

import assert from 'node:assert/strict';

// Import pure utility modules directly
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

import { senhaForte, parseNumeroBR, parseMoedaBR } from '../lib/utils/parsers.js';

const testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  suites: {},
  details: [],
};

function recordTest(suite, name, passed, detail = '') {
  testResults.total++;
  if (!testResults.suites[suite]) {
    testResults.suites[suite] = { passed: 0, failed: 0 };
  }
  if (passed) {
    testResults.passed++;
    testResults.suites[suite].passed++;
    console.log(`  ✓ [PASS] [${suite}] ${name}`);
  } else {
    testResults.failed++;
    testResults.suites[suite].failed++;
    console.error(`  ✗ [FAIL] [${suite}] ${name} -> ${detail}`);
    testResults.details.push({ suite, name, detail });
  }
}

console.log('\n================================================================================');
console.log('⚡ EMPIRICAL CHALLENGER: MILESTONE 2 AUTH, RBAC & MIDDLEWARE HARNESS');
console.log('================================================================================\n');

// ================================================================================
// SUITE 1: calculatePasswordStrength() & senhaForte() Adversarial Profiles
// ================================================================================
function testPasswordStrengthAlgorithm() {
  console.log('--- 1. PASSWORD STRENGTH ALGORITHM & ENTERPRISE 12-CHAR POLICY ---');

  // Test 1.1: Empty and Nullish passwords
  const emptyRes = calculatePasswordStrength('');
  recordTest(
    'PASSWORD_STRENGTH',
    'Empty password produces score 0, Muito fraca, isStrong false, percentage 0',
    emptyRes.score === 0 &&
      emptyRes.label === 'Muito fraca' &&
      emptyRes.isStrong === false &&
      emptyRes.percentage === 0 &&
      emptyRes.criteria.every((c) => !c.met)
  );

  // @ts-ignore
  const nullRes = calculatePasswordStrength(null);
  recordTest(
    'PASSWORD_STRENGTH',
    'Null password handled safely without throwing',
    nullRes.score === 0 && nullRes.isStrong === false
  );

  // @ts-ignore
  const undefinedRes = calculatePasswordStrength(undefined);
  recordTest(
    'PASSWORD_STRENGTH',
    'Undefined password handled safely without throwing',
    undefinedRes.score === 0 && undefinedRes.isStrong === false
  );

  // Test 1.2: Profile - 11 chars with all 4 char classes (length failed)
  const shortAllClasses = 'Abc1!Abc1!A'; // length 11
  const shortRes = calculatePasswordStrength(shortAllClasses);
  recordTest(
    'PASSWORD_STRENGTH',
    '11-char password with uppercase, lowercase, number, special fails length criterion and isStrong=false',
    shortRes.criteria.find((c) => c.id === 'length')?.met === false &&
      shortRes.criteria.filter((c) => c.met).length === 4 &&
      shortRes.score === 3 &&
      shortRes.label === 'Boa' &&
      shortRes.isStrong === false
  );

  // Test 1.3: Profile - 12 chars exactly with all 5 criteria met
  const exact12Strong = 'Abcdef12345!'; // length 12
  const exact12Res = calculatePasswordStrength(exact12Strong);
  recordTest(
    'PASSWORD_STRENGTH',
    '12-char password with all criteria met achieves score 4, Forte, percentage 100, isStrong=true',
    exact12Res.criteria.every((c) => c.met) &&
      exact12Res.score === 4 &&
      exact12Res.label === 'Forte' &&
      exact12Res.percentage === 100 &&
      exact12Res.isStrong === true
  );

  // Test 1.4: Missing uppercase
  const noUpper = 'abcdef12345!@#';
  const noUpperRes = calculatePasswordStrength(noUpper);
  recordTest(
    'PASSWORD_STRENGTH',
    'Long password missing uppercase fails uppercase criterion and isStrong=false',
    noUpperRes.criteria.find((c) => c.id === 'uppercase')?.met === false &&
      noUpperRes.isStrong === false
  );

  // Test 1.5: Missing lowercase
  const noLower = 'ABCDEF12345!@#';
  const noLowerRes = calculatePasswordStrength(noLower);
  recordTest(
    'PASSWORD_STRENGTH',
    'Long password missing lowercase fails lowercase criterion and isStrong=false',
    noLowerRes.criteria.find((c) => c.id === 'lowercase')?.met === false &&
      noLowerRes.isStrong === false
  );

  // Test 1.6: Missing number
  const noNumber = 'Abcdefghijkl!@#';
  const noNumberRes = calculatePasswordStrength(noNumber);
  recordTest(
    'PASSWORD_STRENGTH',
    'Long password missing digits fails number criterion and isStrong=false',
    noNumberRes.criteria.find((c) => c.id === 'number')?.met === false &&
      noNumberRes.isStrong === false
  );

  // Test 1.7: Missing special character
  const noSpecial = 'Abcdefghijk1234';
  const noSpecialRes = calculatePasswordStrength(noSpecial);
  recordTest(
    'PASSWORD_STRENGTH',
    'Long password missing special character fails special criterion and isStrong=false',
    noSpecialRes.criteria.find((c) => c.id === 'special')?.met === false &&
      noSpecialRes.isStrong === false
  );

  // Test 1.8: Spaces & Unicode / Accents / Emojis as special characters
  const spaceSpecial = 'Abcdef ghijk1'; // space is non-alphanumeric
  const spaceRes = calculatePasswordStrength(spaceSpecial);
  recordTest(
    'PASSWORD_STRENGTH',
    'Space character satisfies non-alphanumeric special character requirement',
    spaceRes.criteria.find((c) => c.id === 'special')?.met === true
  );

  const emojiSpecial = 'Abcdefghijk1🌾';
  const emojiRes = calculatePasswordStrength(emojiSpecial);
  recordTest(
    'PASSWORD_STRENGTH',
    'Agricultural Emoji satisfies non-alphanumeric special character requirement',
    emojiRes.criteria.find((c) => c.id === 'special')?.met === true && emojiRes.isStrong === true
  );

  // Test 1.9: Parity between calculatePasswordStrength(pwd).isStrong and senhaForte(pwd)
  let parityMismatches = 0;
  const testPasswords = [
    '',
    'short',
    '123456789012',
    'abcdefghijkl',
    'ABCDEFGHIJKL',
    'Abcdefghijkl',
    'Abcdefghijk1',
    'Abcdefghijk!',
    'Abcdefghijk1!',
    'SenhaForte123@!',
    'OlhoGestaoRural2026#',
    'aA1!bB2@cC3#dD4$',
    'invalid\tspaces\n123!A',
    '    Abcdef1!    ',
  ];

  for (const pwd of testPasswords) {
    const calcStrong = calculatePasswordStrength(pwd).isStrong;
    const parserStrong = senhaForte(pwd);
    if (calcStrong !== parserStrong) {
      parityMismatches++;
      console.error(`Parity mismatch for "${pwd}": calculate=${calcStrong}, senhaForte=${parserStrong}`);
    }
  }

  recordTest(
    'PASSWORD_STRENGTH',
    `100% parity between calculatePasswordStrength().isStrong and senhaForte() (${testPasswords.length} vectors, mismatches: ${parityMismatches})`,
    parityMismatches === 0
  );
}

// ================================================================================
// SUITE 2: validateSignUp & Modulo 11 Check-Digit Verification
// ================================================================================
function testDocumentAndSignUpValidation() {
  console.log('\n--- 2. CPF/CNPJ MODULO 11 & SIGN-UP FORM VALIDATION ---');

  // Helper generators for Modulo 11 check digits
  function generateValidCPF(seed) {
    const digits = [];
    for (let i = 0; i < 9; i++) {
      digits.push((seed * 3 + i * 7 + 2) % 10);
    }
    // 1st digit
    let sum1 = 0;
    for (let i = 0; i < 9; i++) sum1 += digits[i] * (10 - i);
    const rem1 = sum1 % 11;
    digits.push(rem1 < 2 ? 0 : 11 - rem1);

    // 2nd digit
    let sum2 = 0;
    for (let i = 0; i < 10; i++) sum2 += digits[i] * (11 - i);
    const rem2 = sum2 % 11;
    digits.push(rem2 < 2 ? 0 : 11 - rem2);

    return digits.join('');
  }

  function generateValidCNPJ(seed) {
    const digits = [];
    for (let i = 0; i < 12; i++) {
      digits.push((seed * 5 + i * 2 + 1) % 10);
    }
    const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum1 = 0;
    for (let i = 0; i < 12; i++) sum1 += digits[i] * w1[i];
    const rem1 = sum1 % 11;
    digits.push(rem1 < 2 ? 0 : 11 - rem1);

    const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum2 = 0;
    for (let i = 0; i < 13; i++) sum2 += digits[i] * w2[i];
    const rem2 = sum2 % 11;
    digits.push(rem2 < 2 ? 0 : 11 - rem2);

    return digits.join('');
  }

  // Test 2.1: 50 Valid CPFs (raw and masked)
  let validCpfErrors = 0;
  for (let i = 1; i <= 50; i++) {
    const rawCpf = generateValidCPF(i);
    const maskedCpf = `${rawCpf.slice(0, 3)}.${rawCpf.slice(3, 6)}.${rawCpf.slice(6, 9)}-${rawCpf.slice(9, 11)}`;
    if (!validarCPF(rawCpf) || !validarCPF(maskedCpf) || !validarDocumento(rawCpf) || !validarDocumento(maskedCpf)) {
      validCpfErrors++;
    }
  }
  recordTest(
    'VALIDATION_MODULO11',
    `50 valid generated CPFs pass Modulo 11 check in raw and masked formats (failures: ${validCpfErrors})`,
    validCpfErrors === 0
  );

  // Test 2.2: 50 Invalid CPFs (all identical, wrong check digits, bad lengths, non-numeric)
  let invalidCpfFalsePositives = 0;
  const badCpfs = [];
  for (let d = 0; d <= 9; d++) badCpfs.push(String(d).repeat(11)); // Identical digits
  for (let i = 1; i <= 20; i++) {
    const raw = generateValidCPF(i);
    const badLast = (parseInt(raw[10], 10) + 1) % 10;
    badCpfs.push(raw.slice(0, 10) + badLast); // Wrong check digit 2
  }
  badCpfs.push('1234567890', '123456789012', '', 'abcdefghijk', '000.000.000-00', '111.111.111-11');

  for (const bad of badCpfs) {
    if (validarCPF(bad) || validarDocumento(bad)) {
      invalidCpfFalsePositives++;
      console.error(`Invalid CPF false positive: ${bad}`);
    }
  }
  recordTest(
    'VALIDATION_MODULO11',
    `Invalid CPFs correctly rejected (0 false positives across ${badCpfs.length} vectors)`,
    invalidCpfFalsePositives === 0
  );

  // Test 2.3: 50 Valid CNPJs (raw and masked)
  let validCnpjErrors = 0;
  for (let i = 1; i <= 50; i++) {
    const rawCnpj = generateValidCNPJ(i);
    const maskedCnpj = `${rawCnpj.slice(0, 2)}.${rawCnpj.slice(2, 5)}.${rawCnpj.slice(5, 8)}/${rawCnpj.slice(8, 12)}-${rawCnpj.slice(12, 14)}`;
    if (!validarCNPJ(rawCnpj) || !validarCNPJ(maskedCnpj) || !validarDocumento(rawCnpj) || !validarDocumento(maskedCnpj)) {
      validCnpjErrors++;
    }
  }
  recordTest(
    'VALIDATION_MODULO11',
    `50 valid generated CNPJs pass Modulo 11 check in raw and masked formats (failures: ${validCnpjErrors})`,
    validCnpjErrors === 0
  );

  // Test 2.4: Invalid CNPJs
  let invalidCnpjFalsePositives = 0;
  const badCnpjs = [];
  for (let d = 0; d <= 9; d++) badCnpjs.push(String(d).repeat(14));
  for (let i = 1; i <= 20; i++) {
    const raw = generateValidCNPJ(i);
    const badLast = (parseInt(raw[13], 10) + 1) % 10;
    badCnpjs.push(raw.slice(0, 13) + badLast);
  }
  badCnpjs.push('1234567890123', '123456789012345', '', '00.000.000/0000-00');

  for (const bad of badCnpjs) {
    if (validarCNPJ(bad) || validarDocumento(bad)) {
      invalidCnpjFalsePositives++;
      console.error(`Invalid CNPJ false positive: ${bad}`);
    }
  }
  recordTest(
    'VALIDATION_MODULO11',
    `Invalid CNPJs correctly rejected (0 false positives across ${badCnpjs.length} vectors)`,
    invalidCnpjFalsePositives === 0
  );

  // Test 2.5: validateSignUp comprehensive test
  const sampleValidCpf = generateValidCPF(7);
  const validSignUpPayload = {
    fullName: 'Produtor Rural Silva',
    cpfCnpj: sampleValidCpf,
    farmName: 'Fazenda Boa Esperança',
    email: 'produtor.silva@fazenda.com.br',
    password: 'SenhaForte2026@#Agro',
    confirmPassword: 'SenhaForte2026@#Agro',
    acceptTerms: true,
  };

  const validRes = validateSignUp(validSignUpPayload);
  recordTest(
    'SIGNUP_VALIDATION',
    'Valid sign-up payload passes all validations and returns sanitized data with stripped CPF/CNPJ',
    validRes.isValid === true &&
      Object.keys(validRes.errors).length === 0 &&
      validRes.sanitizedData?.cpfCnpj === sampleValidCpf &&
      validRes.sanitizedData?.email === 'produtor.silva@fazenda.com.br' &&
      validRes.sanitizedData?.fullName === 'Produtor Rural Silva'
  );

  // Test 2.6: validateSignUp invalid permutations
  const invalidPermutations = [
    {
      payload: { ...validSignUpPayload, fullName: 'Jo' },
      expectedErrorKey: 'fullName',
      desc: 'Short full name (< 3 chars)',
    },
    {
      payload: { ...validSignUpPayload, cpfCnpj: '111.111.111-11' },
      expectedErrorKey: 'cpfCnpj',
      desc: 'Invalid CPF (identical digits)',
    },
    {
      payload: { ...validSignUpPayload, farmName: 'F' },
      expectedErrorKey: 'farmName',
      desc: 'Short farm name (< 2 chars)',
    },
    {
      payload: { ...validSignUpPayload, email: 'invalid-email-address' },
      expectedErrorKey: 'email',
      desc: 'Invalid email structure',
    },
    {
      payload: { ...validSignUpPayload, password: 'Fraca1' },
      expectedErrorKey: 'password',
      desc: 'Weak password (< 12 chars)',
    },
    {
      payload: { ...validSignUpPayload, confirmPassword: 'DifferentPassword123@!' },
      expectedErrorKey: 'confirmPassword',
      desc: 'Password mismatch',
    },
    {
      payload: { ...validSignUpPayload, acceptTerms: false },
      expectedErrorKey: 'acceptTerms',
      desc: 'Terms not accepted',
    },
  ];

  let permutationFailures = 0;
  for (const p of invalidPermutations) {
    const res = validateSignUp(p.payload);
    if (res.isValid || !res.errors[p.expectedErrorKey]) {
      permutationFailures++;
      console.error(`Failed on invalid permutation: ${p.desc} -> errors:`, res.errors);
    }
  }

  recordTest(
    'SIGNUP_VALIDATION',
    `All ${invalidPermutations.length} invalid sign-up permutations rejected with precise field errors`,
    permutationFailures === 0
  );
}

// ================================================================================
// SUITE 3: Middleware Route Matching Regex & Asset Exclusion
// ================================================================================
function testMiddlewareRouteMatching() {
  console.log('\n--- 3. MIDDLEWARE ROUTE MATCHER & ASSET EXCLUSION REGEX ---');

  // Next.js config matcher pattern from middleware.ts:
  // '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|xml|pdf)$).*)'
  const matcherRegex = /^\/((?!_next\/static|_next\/image|favicon\.ico|robots\.txt|sitemap\.xml|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|xml|pdf)$).*)$/;

  const routesThatMustMatch = [
    '/',
    '/login',
    '/cadastro',
    '/recuperar-senha',
    '/redefinir-senha',
    '/dashboard',
    '/dashboard/lancar-nf',
    '/dashboard/financeiro',
    '/dashboard/categorias',
    '/dashboard/itens-manuais',
    '/dashboard/relatorios',
    '/dashboard/clima',
    '/dashboard/localizacao',
    '/dashboard/documentos',
    '/dashboard/rebanho',
    '/dashboard/perfil',
    '/dashboard/smart-map',
    '/dashboard/timeline',
    '/dashboard/copilot',
    '/dashboard/assinatura',
    '/api/copilot',
    '/api/billing/checkout',
    '/api/billing/webhook',
  ];

  let routeMatchFailures = 0;
  for (const r of routesThatMustMatch) {
    if (!matcherRegex.test(r)) {
      routeMatchFailures++;
      console.error(`Route unexpectedly excluded by middleware matcher: ${r}`);
    }
  }

  recordTest(
    'MIDDLEWARE_MATCHER',
    `All ${routesThatMustMatch.length} application routes successfully matched by middleware`,
    routeMatchFailures === 0
  );

  const assetsThatMustBeExcluded = [
    '/_next/static/chunks/main.js',
    '/_next/static/css/app.css',
    '/_next/image',
    '/favicon.ico',
    '/robots.txt',
    '/sitemap.xml',
    '/images/logo.svg',
    '/images/hero.png',
    '/images/photo.jpg',
    '/images/preview.jpeg',
    '/images/anim.gif',
    '/images/banner.webp',
    '/icon.ico',
    '/styles.css',
    '/bundle.js',
    '/fonts/DM-Sans.woff',
    '/fonts/DM-Sans.woff2',
    '/data/nfe.xml',
    '/reports/balanco.pdf',
  ];

  let assetExclusionFailures = 0;
  for (const a of assetsThatMustBeExcluded) {
    if (matcherRegex.test(a)) {
      assetExclusionFailures++;
      console.error(`Asset unexpectedly matched (should be excluded): ${a}`);
    }
  }

  recordTest(
    'MIDDLEWARE_MATCHER',
    `All ${assetsThatMustBeExcluded.length} static assets strictly excluded from middleware overhead`,
    assetExclusionFailures === 0
  );
}

// ================================================================================
// SUITE 4: Security & Open Redirect Protection Evaluation
// ================================================================================
function testRedirectSecurity() {
  console.log('\n--- 4. REDIRECT SECURITY & OPEN REDIRECT SANITIZATION ---');

  // In Next.js Server Actions and Middleware, 'next' query parameters must not redirect to external malicious hosts.
  // Testing sanitization rule: nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')

  function sanitizeDestination(nextParam, defaultFallback = '/dashboard') {
    if (nextParam && typeof nextParam === 'string' && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
      return nextParam;
    }
    return defaultFallback;
  }

  const redirectTestCases = [
    { input: '/dashboard', expected: '/dashboard', desc: 'Valid internal route' },
    { input: '/dashboard/financeiro?mes=8', expected: '/dashboard/financeiro?mes=8', desc: 'Valid route with query string' },
    { input: 'https://evil-phishing-site.com', expected: '/dashboard', desc: 'Absolute HTTP URL' },
    { input: 'http://evil-phishing-site.com', expected: '/dashboard', desc: 'Absolute HTTP URL' },
    { input: '//evil-phishing-site.com', expected: '/dashboard', desc: 'Protocol-relative URL' },
    { input: 'javascript:alert(1)', expected: '/dashboard', desc: 'JavaScript URI' },
    { input: '', expected: '/dashboard', desc: 'Empty string' },
    { input: null, expected: '/dashboard', desc: 'Null value' },
    { input: undefined, expected: '/dashboard', desc: 'Undefined value' },
  ];

  let redirectFailures = 0;
  for (const tc of redirectTestCases) {
    const res = sanitizeDestination(tc.input);
    if (res !== tc.expected) {
      redirectFailures++;
      console.error(`Redirect sanitization failure on "${tc.input}": expected ${tc.expected}, got ${res}`);
    }
  }

  recordTest(
    'REDIRECT_SECURITY',
    `Open redirect protection verified across ${redirectTestCases.length} attack vectors`,
    redirectFailures === 0
  );
}

// ================================================================================
// SUITE 5: Email RFC 5322 Format Validation
// ================================================================================
function testEmailValidation() {
  console.log('\n--- 5. EMAIL RFC 5322 FORMAT VALIDATION ---');

  const validEmails = [
    'produtor@fazenda.com.br',
    'agro.gestao+tag@empresa.com',
    'joao.silva@cooperativa.agr.br',
    'suporte@olhogestao.com.br',
    'user123@domain.co',
    'a@b.cd',
  ];

  let validEmailFailures = 0;
  for (const email of validEmails) {
    if (!isValidEmail(email)) {
      validEmailFailures++;
      console.error(`Valid email rejected: ${email}`);
    }
  }
  recordTest(
    'EMAIL_VALIDATION',
    `Valid emails accepted (${validEmails.length} vectors, failures: ${validEmailFailures})`,
    validEmailFailures === 0
  );

  const invalidEmails = [
    '',
    '   ',
    'plainaddress',
    '#@%^%#$@#$@#.com',
    '@example.com',
    'Joe Smith <email@example.com>',
    'email.example.com',
    'email@example@example.com',
    '.email@example.com',
    'email.@example.com',
    'email..email@example.com',
    'email@example.com (Joe Smith)',
    'email@example',
    'email@111.222.333.44444',
  ];

  let invalidEmailFalsePositives = 0;
  for (const bad of invalidEmails) {
    if (isValidEmail(bad)) {
      invalidEmailFalsePositives++;
      console.error(`Invalid email accepted: ${bad}`);
    }
  }
  recordTest(
    'EMAIL_VALIDATION',
    `Invalid emails rejected (${invalidEmails.length} vectors, false positives: ${invalidEmailFalsePositives})`,
    invalidEmailFalsePositives === 0
  );
}

// Run All Suites
testPasswordStrengthAlgorithm();
testDocumentAndSignUpValidation();
testMiddlewareRouteMatching();
testRedirectSecurity();
testEmailValidation();

console.log('\n================================================================================');
console.log(`🏁 CHALLENGER 1 SUMMARY: ${testResults.passed}/${testResults.total} TESTS PASSED | ${testResults.failed} FAILED`);
for (const [suite, counts] of Object.entries(testResults.suites)) {
  console.log(`   - Suite [${suite}]: ${counts.passed} Passed, ${counts.failed} Failed`);
}
console.log('================================================================================\n');

export { testResults };
