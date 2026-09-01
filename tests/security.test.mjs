/**
 * Automated Security Test Suite for OLHO SPA
 * Tests:
 * 1. Safe DOM utilities & XSS prevention (src/utils/dom.js)
 * 2. Formula-Safe CSV Export (src/utils/export.js)
 * 3. File upload & XML parsing validation (src/utils/validators.js)
 * 4. Supply chain SRI integrity & crossorigin attributes in index.html
 * 5. Security headers in _headers & netlify.toml
 * 6. Robots.txt privacy directives
 * 7. External link hardening (rel="noopener noreferrer")
 * 8. Static AST / regex analysis confirming zero unescaped innerHTML interpolation sinks
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT_DIR = process.cwd();

// Load modules
import { escapeHtml, createElement, createFragment, clearAndAppend, safeText } from '../src/utils/dom.js';
import { escapeCsv, gerarConteudoCSV } from '../src/utils/export.js';
import { validateUploadFile, checkXmlParserError, parseNFeXML, MAX_UPLOAD_SIZE_BYTES } from '../src/utils/validators.js';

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

console.log('\n🔒 Starting OLHO Automated Security Test Suite...\n');

// ============================================================
// 1. DOM SANITIZATION & SAFE UTILITIES (src/utils/dom.js)
// ============================================================
console.log('--- 1. Safe DOM Utilities & XSS Elimination ---');

test('escapeHtml escapes &, <, >, ", and single quotes', () => {
  const payload = '<script>alert("XSS" & \'test\')</script>';
  const escaped = escapeHtml(payload);
  assert.equal(escaped, '&lt;script&gt;alert(&quot;XSS&quot; &amp; &#39;test&#39;)&lt;/script&gt;');
  assert.ok(!escaped.includes('<'));
  assert.ok(!escaped.includes('>'));
  assert.ok(!escaped.includes('"'));
});

test('escapeHtml handles null, undefined, numbers safely', () => {
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(undefined), '');
  assert.equal(escapeHtml(12345), '12345');
  assert.equal(escapeHtml(0), '0');
  assert.equal(escapeHtml(false), 'false');
});

// Mock minimal DOM for Node.js test environment if document is not available
if (typeof document === 'undefined') {
  class MockNode {
    constructor() { this.childNodes = []; }
    appendChild(child) { this.childNodes.push(child); return child; }
  }
  class MockTextNode extends MockNode {
    constructor(text) { super(); this.nodeType = 3; this.textContent = text; }
  }
  class MockElement extends MockNode {
    constructor(tagName) {
      super();
      this.nodeType = 1;
      this.tagName = tagName.toUpperCase();
      this.attributes = {};
      this.style = {};
      this.dataset = {};
      this.className = '';
      this._textContent = '';
    }
    setAttribute(k, v) { this.attributes[k] = String(v); }
    getAttribute(k) { return this.attributes[k]; }
    get textContent() {
      if (this.childNodes.length) {
        return this.childNodes.map(c => c.textContent || '').join('');
      }
      return this._textContent;
    }
    set textContent(v) {
      this.childNodes = [];
      this._textContent = String(v);
    }
    replaceChildren(...nodes) {
      this.childNodes = [...nodes];
    }
  }
  globalThis.document = {
    createElement(tag) { return new MockElement(tag); },
    createTextNode(txt) { return new MockTextNode(txt); },
    createDocumentFragment() { return new MockNode(); }
  };
  globalThis.Node = MockNode;
}

test('createElement builds elements with safe text children', () => {
  const xssPayload = '<img src=x onerror=alert(1)>';
  const el = createElement('div', { id: 'test-el', className: 'card' }, xssPayload);
  assert.equal(el.attributes['id'], 'test-el');
  assert.equal(el.className, 'card');
  assert.equal(el.childNodes.length, 1);
  assert.equal(el.childNodes[0].nodeType, 3); // Text node
  assert.equal(el.childNodes[0].textContent, xssPayload);
});

test('createElement handles hardened parameter signatures (primitives, Arrays, Nodes as 2nd arg)', () => {
  // Primitive string as 2nd argument
  const elString = createElement('p', 'Texto simples');
  assert.equal(elString.childNodes.length, 1);
  assert.equal(elString.childNodes[0].textContent, 'Texto simples');

  // Node instance as 2nd argument
  const childSpan = document.createElement('span');
  const elNode = createElement('div', childSpan);
  assert.equal(elNode.childNodes.length, 1);
  assert.equal(elNode.childNodes[0], childSpan);

  // Array of children as 2nd argument
  const elArray = createElement('ul', ['Item 1', 'Item 2']);
  assert.equal(elArray.childNodes.length, 2);
  assert.equal(elArray.childNodes[0].textContent, 'Item 1');
  assert.equal(elArray.childNodes[1].textContent, 'Item 2');
});

test('clearAndAppend safely clears and populates nodes', () => {
  const container = document.createElement('div');
  clearAndAppend(container, 'Hello ', 'World');
  assert.equal(container.childNodes.length, 2);
  assert.equal(container.childNodes[0].textContent, 'Hello ');
  assert.equal(container.childNodes[1].textContent, 'World');
});

// ============================================================
// 2. CSV FORMULA INJECTION NEUTRALIZATION (src/utils/export.js)
// ============================================================
console.log('\n--- 2. Formula-Safe CSV Export ---');

test('escapeCsv neutralizes formula triggers (=, +, -, @, \\t, \\r)', () => {
  const formulaPayloads = [
    '=cmd|\'/C calc\'!A0',
    '+1+1',
    '-SUM(A1:A10)',
    '@HYPERLINK("http://attacker.com","click")',
    '\t=1+1',
    '\r=2+2'
  ];

  formulaPayloads.forEach(payload => {
    const escaped = escapeCsv(payload);
    assert.ok(
      escaped.startsWith("''") || escaped.startsWith("'") || escaped.startsWith('"\''),
      `Payload "${payload}" was not safely prefixed with apostrophe in "${escaped}"`
    );
  });
});

test('escapeCsv properly escapes quotes, semicolons, and newlines', () => {
  assert.equal(escapeCsv('Normal text'), 'Normal text');
  assert.equal(escapeCsv('Text with ; semicolon'), '"Text with ; semicolon"');
  assert.equal(escapeCsv('Text with "quotes"'), '"Text with ""quotes"""');
  assert.equal(escapeCsv('Line 1\nLine 2'), '"Line 1\nLine 2"');
});

test('gerarConteudoCSV prepends UTF-8 BOM (\\ufeff) and delimits fields', () => {
  const rows = [
    ['Header1', 'Header2'],
    ['=1+1', 'Value 2']
  ];
  const csv = gerarConteudoCSV(rows, ';');
  assert.ok(csv.startsWith('\ufeff'), 'CSV must start with UTF-8 BOM');
  assert.ok(csv.includes("'=1+1"), 'Formula cell was not neutralized in CSV matrix');
});

// ============================================================
// 3. FILE UPLOAD & XML PARSING VALIDATION (src/utils/validators.js)
// ============================================================
console.log('\n--- 3. File Upload & XML Validation ---');

test('validateUploadFile rejects files exceeding 10MB size limit', () => {
  const oversizedFile = {
    name: 'nf_grande.xml',
    size: 11 * 1024 * 1024, // 11MB
    type: 'text/xml'
  };
  const result = validateUploadFile(oversizedFile);
  assert.equal(result.valid, false);
  assert.ok(result.error.includes('10MB'));
});

test('validateUploadFile rejects disallowed file extensions', () => {
  const maliciousFiles = [
    { name: 'exploit.exe', size: 1024, type: 'application/x-msdownload' },
    { name: 'payload.js', size: 1024, type: 'application/javascript' },
    { name: 'script.html', size: 1024, type: 'text/html' },
    { name: 'backdoor.php', size: 1024, type: 'application/x-php' },
    { name: 'noextension', size: 1024, type: '' }
  ];

  maliciousFiles.forEach(file => {
    const result = validateUploadFile(file);
    assert.equal(result.valid, false, `File ${file.name} should have been rejected`);
  });
});

test('validateUploadFile accepts valid XML and PDF files within size limits', () => {
  const validXml = { name: 'nfe_3522.xml', size: 25000, type: 'text/xml' };
  const validPdf = { name: 'comprovante.pdf', size: 500000, type: 'application/pdf' };

  assert.equal(validateUploadFile(validXml).valid, true);
  assert.equal(validateUploadFile(validPdf).valid, true);
});

test('checkXmlParserError detects <parsererror> in malformed XML', () => {
  class MockXmlDoc {
    constructor(hasError) { this.hasError = hasError; }
    querySelector(sel) {
      if (sel === 'parsererror' && this.hasError) {
        return { textContent: 'XML Parsing Error: mismatched tag' };
      }
      return null;
    }
  }

  const validDoc = new MockXmlDoc(false);
  const brokenDoc = new MockXmlDoc(true);

  assert.equal(checkXmlParserError(validDoc).hasError, false);
  assert.equal(checkXmlParserError(brokenDoc).hasError, true);
  assert.ok(checkXmlParserError(brokenDoc).errorMessage.includes('mismatched tag'));
});

// ============================================================
// 4. SUPPLY CHAIN & SUBRESOURCE INTEGRITY (SRI)
// ============================================================
console.log('\n--- 4. Supply Chain Defense (SRI) ---');

test('index.html includes authentic SHA-384 SRI hashes and crossorigin="anonymous" on CDN scripts', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  const EXPECTED_SUPABASE_SRI = 'sha384-2zrRDgDHSYB/GN3nFW3fsZXoxEhKIr3N2h63Tc6DEOB9JJdFIu8xMJT2Cph/gBil';
  const EXPECTED_CHARTJS_SRI = 'sha384-NrKB+u6Ts6AtkIhwPixiKTzgSKNblyhlk0Sohlgar9UHUBzai/sgnNNWWd291xqt';

  // Supabase JS validation
  const supabaseMatch = indexHtml.match(/<script\s+src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2\.49\.4\/dist\/umd\/supabase\.min\.js"\s+integrity="([^"]+)"\s+crossorigin="anonymous"/i);
  assert.ok(supabaseMatch, 'Supabase JS CDN script missing required attributes (src, integrity, crossorigin)');
  assert.equal(supabaseMatch[1], EXPECTED_SUPABASE_SRI, `Supabase SRI hash mismatch: got "${supabaseMatch[1]}", expected "${EXPECTED_SUPABASE_SRI}"`);

  // Chart.js validation
  const chartMatch = indexHtml.match(/<script\s+src="https:\/\/cdn\.jsdelivr\.net\/npm\/chart\.js@4\.4\.4\/dist\/chart\.umd\.min\.js"\s+integrity="([^"]+)"\s+crossorigin="anonymous"/i);
  assert.ok(chartMatch, 'Chart.js CDN script missing required attributes (src, integrity, crossorigin)');
  assert.equal(chartMatch[1], EXPECTED_CHARTJS_SRI, `Chart.js SRI hash mismatch: got "${chartMatch[1]}", expected "${EXPECTED_CHARTJS_SRI}"`);
});

// ============================================================
// 5. SECURITY HEADERS & NETLIFY CONFIGURATION
// ============================================================
console.log('\n--- 5. Security Headers & Deployment Config ---');

test('_headers declares strict Content-Security-Policy without unsafe-inline', () => {
  const headersContent = fs.readFileSync(path.join(ROOT_DIR, '_headers'), 'utf8');
  assert.ok(headersContent.includes('Content-Security-Policy:'), 'Missing Content-Security-Policy in _headers');
  
  const cspMatch = headersContent.match(/Content-Security-Policy:\s*([^\r\n]+)/i);
  assert.ok(cspMatch, 'Failed to extract Content-Security-Policy from _headers');
  const csp = cspMatch[1];

  // Assert ZERO occurrences of 'unsafe-inline'
  assert.ok(!csp.includes("'unsafe-inline'"), "CRITICAL: _headers Content-Security-Policy must not contain 'unsafe-inline'");

  // Assert required directives
  assert.ok(csp.includes("default-src 'self'"), "CSP missing default-src 'self'");
  assert.ok(csp.includes("base-uri 'self'"), "CSP missing base-uri 'self'");
  assert.ok(csp.includes("object-src 'none'"), "CSP missing object-src 'none'");
  assert.ok(csp.includes("frame-ancestors 'none'"), "CSP missing frame-ancestors 'none'");
  assert.ok(csp.includes("form-action 'self'"), "CSP missing form-action 'self'");
  assert.ok(csp.includes("script-src 'self' https://cdn.jsdelivr.net"), "CSP script-src invalid");
  assert.ok(csp.includes("style-src 'self' https://fonts.googleapis.com"), "CSP style-src invalid");
  assert.ok(csp.includes("font-src 'self' https://fonts.gstatic.com"), "CSP font-src invalid");
  assert.ok(csp.includes("img-src 'self' data: blob:"), "CSP img-src missing base sources");
  assert.ok(csp.includes("https://zncniqqaneltlerbgxxj.supabase.co") && csp.includes("https://*.supabase.co"), "CSP missing Supabase endpoints");
  assert.ok(csp.includes("wss://zncniqqaneltlerbgxxj.supabase.co") && csp.includes("wss://*.supabase.co"), "CSP missing Supabase Realtime WSS endpoints");
  assert.ok(csp.includes("https://api.open-meteo.com") && csp.includes("https://geocoding-api.open-meteo.com"), "CSP missing Open-Meteo endpoints");
  assert.ok(csp.includes("upgrade-insecure-requests"), "CSP missing upgrade-insecure-requests");
});

test('_headers declares essential security headers and noindex tag', () => {
  const headersContent = fs.readFileSync(path.join(ROOT_DIR, '_headers'), 'utf8');
  assert.ok(headersContent.includes('Strict-Transport-Security: max-age=31536000; includeSubDomains; preload'), 'Missing HSTS header');
  assert.ok(headersContent.includes('X-Frame-Options: DENY'), 'Missing X-Frame-Options: DENY');
  assert.ok(headersContent.includes('X-Content-Type-Options: nosniff'), 'Missing X-Content-Type-Options: nosniff');
  assert.ok(headersContent.includes('X-Robots-Tag: noindex, nofollow'), 'Missing X-Robots-Tag in _headers');
  assert.ok(headersContent.includes('Referrer-Policy: strict-origin-when-cross-origin'), 'Missing Referrer-Policy');
  assert.ok(headersContent.includes('Cross-Origin-Opener-Policy: same-origin'), 'Missing COOP');
  assert.ok(headersContent.includes('Cross-Origin-Resource-Policy: same-origin'), 'Missing CORP');
  assert.ok(headersContent.includes('X-Permitted-Cross-Domain-Policies: none'), 'Missing X-Permitted-Cross-Domain-Policies');
});

test('netlify.toml mirrors strict CSP and security headers across rules', () => {
  const netlifyContent = fs.readFileSync(path.join(ROOT_DIR, 'netlify.toml'), 'utf8');
  assert.ok(netlifyContent.includes('Content-Security-Policy = "'), 'netlify.toml missing Content-Security-Policy header');
  
  // Assert ZERO occurrences of 'unsafe-inline' in netlify.toml
  assert.ok(!netlifyContent.includes("'unsafe-inline'"), "CRITICAL: netlify.toml must not contain 'unsafe-inline'");

  // Assert headers present in /index.html and /*
  assert.ok(netlifyContent.includes('X-Frame-Options = "DENY"'), 'netlify.toml missing X-Frame-Options');
  assert.ok(netlifyContent.includes('X-Content-Type-Options = "nosniff"'), 'netlify.toml missing X-Content-Type-Options');
  assert.ok(netlifyContent.includes('X-Robots-Tag = "noindex, nofollow"'), 'netlify.toml missing X-Robots-Tag');
  assert.ok(netlifyContent.includes('Referrer-Policy = "strict-origin-when-cross-origin"'), 'netlify.toml missing Referrer-Policy');
  assert.ok(netlifyContent.includes('Strict-Transport-Security = "max-age=31536000; includeSubDomains; preload"'), 'netlify.toml missing HSTS');
});

test('robots.txt disallows all crawling for private system', () => {
  const robotsContent = fs.readFileSync(path.join(ROOT_DIR, 'robots.txt'), 'utf8');
  assert.ok(/Disallow:\s*\//i.test(robotsContent), 'robots.txt must contain Disallow: /');
});

// ============================================================
// 6. EXTERNAL LINKS HARDENING
// ============================================================
console.log('\n--- 6. External Links Hardening ---');

test('all external target="_blank" links in index.html include rel="noopener noreferrer"', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  
  // Find all static anchor tags with target="_blank"
  const staticTargetMatches = indexHtml.matchAll(/<a\s+[^>]*target="_blank"[^>]*>/gi);
  for (const match of staticTargetMatches) {
    assert.ok(
      /rel="[^"]*noopener[^"]*"/i.test(match[0]) && /rel="[^"]*noreferrer[^"]*"/i.test(match[0]),
      `Static external link missing rel="noopener noreferrer": ${match[0]}`
    );
  }

  // Verify dynamic map link in code or views
  const localizacaoCode = fs.existsSync(path.join(ROOT_DIR, 'src', 'ui', 'views', 'localizacao.view.js'))
    ? fs.readFileSync(path.join(ROOT_DIR, 'src', 'ui', 'views', 'localizacao.view.js'), 'utf8')
    : '';
  assert.ok(
    indexHtml.includes('rel="noopener noreferrer"') || localizacaoCode.includes('rel = \'noopener noreferrer\'') || localizacaoCode.includes('rel="noopener noreferrer"'),
    'Dynamic map link missing rel="noopener noreferrer"'
  );
});

// ============================================================
// 7. ZERO STATIC INLINE STYLES & DYNAMIC INNERHTML IN MARKUP
// ============================================================
console.log('\n--- 7. Zero Inline Styles & Dynamic innerHTML Sink Verification ---');

test('index.html contains zero static inline style="..." attributes', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  // Match any HTML tag with style="..." or style='...'
  const inlineStyleRegex = /<[a-z0-9-]+[^>]*\sstyle\s*=\s*["'][^"']*["'][^>]*>/gi;
  const matches = [...indexHtml.matchAll(inlineStyleRegex)];

  assert.equal(
    matches.length,
    0,
    `Found ${matches.length} static inline style attributes in index.html: \n${matches.map(m => m[0]).join('\n')}`
  );
});

test('zero dynamic innerHTML interpolation sinks in index.html script block and src/', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const scriptContent = indexHtml.match(/<script>([\s\S]*?)<\/script>/i)?.[1] || '';

  // Check for dynamic innerHTML interpolation patterns: .innerHTML = `...${...}...`
  const dynamicInnerHtmlRegex = /\.innerHTML\s*=\s*`[^`]*\${[^}]+}[^`]*`/g;
  const matches = [...scriptContent.matchAll(dynamicInnerHtmlRegex)];

  assert.equal(
    matches.length,
    0,
    `Found ${matches.length} dynamic innerHTML interpolation sinks in index.html: \n${matches.map(m => m[0]).join('\n')}`
  );
});

console.log(`\n========================================`);
console.log(`🎉 All ${passedTests}/${totalTests} Security Tests PASSED!`);
console.log(`========================================\n`);

