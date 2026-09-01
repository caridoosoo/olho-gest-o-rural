/**
 * DevOps & Edge Deployment Static Validator for OLHO SPA
 * 
 * Verifies:
 * 1. 100% CSP directive parity across _headers and netlify.toml with zero 'unsafe-inline'.
 * 2. Mandatory strict security headers: HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, X-Robots-Tag, COOP, CORP.
 * 3. Static asset cache-control policies (immutable assets vs revalidated index.html).
 * 4. ES module file tree and relative import path integrity.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const errors = [];
const successes = [];

function check(assertion, message) {
  if (assertion) {
    successes.push(message);
  } else {
    errors.push(message);
  }
}

console.log('\n🚀 Starting OLHO DevOps & Edge Configuration Static Validator...\n');

// 1. Read configuration files
const headersPath = path.join(ROOT_DIR, '_headers');
const netlifyTomlPath = path.join(ROOT_DIR, 'netlify.toml');
const indexHtmlPath = path.join(ROOT_DIR, 'index.html');
const robotsTxtPath = path.join(ROOT_DIR, 'robots.txt');

check(fs.existsSync(headersPath), '_headers file exists in repository root');
check(fs.existsSync(netlifyTomlPath), 'netlify.toml file exists in repository root');
check(fs.existsSync(indexHtmlPath), 'index.html file exists in repository root');
check(fs.existsSync(robotsTxtPath), 'robots.txt file exists in repository root');

const headersContent = fs.existsSync(headersPath) ? fs.readFileSync(headersPath, 'utf8') : '';
const netlifyContent = fs.existsSync(netlifyTomlPath) ? fs.readFileSync(netlifyTomlPath, 'utf8') : '';
const indexHtmlContent = fs.existsSync(indexHtmlPath) ? fs.readFileSync(indexHtmlPath, 'utf8') : '';
const robotsContent = fs.existsSync(robotsTxtPath) ? fs.readFileSync(robotsTxtPath, 'utf8') : '';

// 2. CSP Parity & Zero unsafe-inline Check
console.log('--- 1. Content Security Policy & Zero unsafe-inline Audit ---');

const headersCspMatch = headersContent.match(/Content-Security-Policy:\s*([^\r\n]+)/i);
const netlifyCspMatch = netlifyContent.match(/Content-Security-Policy\s*=\s*"([^"]+)"/i);

check(headersCspMatch !== null, 'CSP declared in _headers');
check(netlifyCspMatch !== null, 'CSP declared in netlify.toml');

const headersCsp = headersCspMatch ? headersCspMatch[1].trim() : '';
const netlifyCsp = netlifyCspMatch ? netlifyCspMatch[1].trim() : '';

// Zero unsafe-inline / unsafe-eval
check(!headersContent.includes("'unsafe-inline'"), "Zero occurrences of 'unsafe-inline' in _headers");
check(!netlifyContent.includes("'unsafe-inline'"), "Zero occurrences of 'unsafe-inline' in netlify.toml");
check(!headersContent.includes("'unsafe-eval'"), "Zero occurrences of 'unsafe-eval' in _headers");
check(!netlifyContent.includes("'unsafe-eval'"), "Zero occurrences of 'unsafe-eval' in netlify.toml");

// CSP Directives Verification
const requiredCspDirectives = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' https://cdn.jsdelivr.net",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co",
  "connect-src 'self' https://zncniqqaneltlerbgxxj.supabase.co wss://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com https://geocoding-api.open-meteo.com",
  "manifest-src 'self'",
  "worker-src 'self'",
  "upgrade-insecure-requests"
];

for (const directive of requiredCspDirectives) {
  check(headersCsp.includes(directive), `_headers CSP contains directive: ${directive}`);
  check(netlifyCsp.includes(directive), `netlify.toml CSP contains directive: ${directive}`);
}

check(headersCsp === netlifyCsp, '100% CSP string parity between _headers and netlify.toml');

// 3. Strict Security Headers Check
console.log('\n--- 2. Security Headers & Defense-in-Depth Audit ---');

const securityHeaders = [
  { key: 'Strict-Transport-Security', val: 'max-age=31536000; includeSubDomains; preload' },
  { key: 'X-Frame-Options', val: 'DENY' },
  { key: 'X-Content-Type-Options', val: 'nosniff' },
  { key: 'X-Robots-Tag', val: 'noindex, nofollow' },
  { key: 'Referrer-Policy', val: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', val: 'geolocation=(self), camera=(), microphone=(), payment=(), usb=()' },
  { key: 'Cross-Origin-Opener-Policy', val: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', val: 'same-origin' },
  { key: 'X-Permitted-Cross-Domain-Policies', val: 'none' }
];

for (const header of securityHeaders) {
  check(headersContent.includes(`${header.key}: ${header.val}`), `_headers contains ${header.key}: ${header.val}`);
  check(netlifyContent.includes(`${header.key} = "${header.val}"`), `netlify.toml contains ${header.key} = "${header.val}"`);
}

// 4. Cache Control Directives
console.log('\n--- 3. Static Asset Caching Policy Audit ---');

check(headersContent.includes('Cache-Control: public, max-age=0, must-revalidate'), '_headers declares HTML revalidation cache policy');
check(netlifyContent.includes('Cache-Control = "public, max-age=0, must-revalidate"'), 'netlify.toml declares HTML revalidation cache policy');

check(headersContent.includes('Cache-Control: public, max-age=31536000, immutable'), '_headers declares immutable static asset cache policy');
check(netlifyContent.includes('Cache-Control = "public, max-age=31536000, immutable"'), 'netlify.toml declares immutable static asset cache policy');

check(headersContent.includes('Cache-Control: public, max-age=86400'), '_headers declares manifest caching');
check(netlifyContent.includes('Cache-Control = "public, max-age=86400"'), 'netlify.toml declares manifest caching');

// 5. Robots.txt Privacy Directives
check(/Disallow:\s*\//i.test(robotsContent), 'robots.txt enforces full Disallow: /');

// 6. ES Module Import Integrity
console.log('\n--- 4. ES Module Syntax & Import Path Integrity ---');

function getAllJsFiles(dir) {
  let files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(getAllJsFiles(fullPath));
    } else if (entry.isFile() && (entry.name.endsWith('.js') || entry.name.endsWith('.mjs'))) {
      files.push(fullPath);
    }
  }
  return files;
}

const srcFiles = getAllJsFiles(path.join(ROOT_DIR, 'src'));
check(srcFiles.length >= 15, `Found ${srcFiles.length} ES modules under src/`);

for (const filePath of srcFiles) {
  const content = fs.readFileSync(filePath, 'utf8');
  const dirName = path.dirname(filePath);

  // Match relative import / export from '...'
  const importRegex = /(?:import|export)\s+(?:[\s\S]*?from\s+)?['"](\.[^'"]+)['"]/g;
  let match;
  while ((match = importRegex.exec(content)) !== null) {
    const relativePath = match[1];
    const resolvedPath = path.resolve(dirName, relativePath);

    const existsDirect = fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile();
    const existsWithJs = fs.existsSync(resolvedPath + '.js') && fs.statSync(resolvedPath + '.js').isFile();

    check(
      existsDirect || existsWithJs,
      `Import target exists: "${relativePath}" in ${path.relative(ROOT_DIR, filePath)}`
    );
  }
}

// 7. Output Result Summary
console.log('\n======================================================');
console.log(`📊 DevOps Validation: ${successes.length} Checks PASSED, ${errors.length} FAILED`);
console.log('======================================================\n');

if (errors.length > 0) {
  console.error('❌ Validation Failures:');
  errors.forEach(err => console.error(`   - ${err}`));
  process.exit(1);
} else {
  console.log('🎉 All DevOps, CSP parity, and ES Module integrity checks passed cleanly!\n');
}
