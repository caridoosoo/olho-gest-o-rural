/**
 * M6 — production hardening: regressões permanentes de segurança operacional.
 * Findings dos milestones anteriores, travados como teste.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const exists = (p) => fs.existsSync(path.join(root, p));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('M6 — .env.example cobre todas as vars lidas pelo código, sem valores reais', () => {
  const example = read('.env.example');
  const codeVars = new Set();
  const walk = (d) => {
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const rel = `${d}/${e.name}`;
      if (e.isDirectory()) { walk(rel); continue; }
      if (!/\.(ts|tsx)$/.test(e.name)) continue;
      const src = read(rel);
      for (const m of src.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) {
        if (m[1] !== 'NODE_ENV') codeVars.add(m[1]);
      }
    }
  };
  walk('app');
  walk('lib');
  const missing = [...codeVars].filter((v) => !example.includes(v));
  assert.deepEqual(missing, [], `vars sem documentação: ${missing.join(', ')}`);
  assert.ok(!/APP_USR-[A-Za-z0-9_-]{8,}/.test(example), 'sem token real no example');
  assert.ok(!/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/.test(example), 'sem JWT real no example');
});

test('M6 — rotas billing não vazam detalhes de erro', () => {
  for (const f of ['app/api/billing/webhook/route.ts', 'app/api/billing/checkout/route.ts']) {
    const src = read(f);
    assert.ok(!src.includes('details: updateError.message'), `${f}: sem details`);
    assert.ok(!/message \}, \{ status: 500 \}\);/.test(src.replace('message: \'Falha', 'X').replace("message: 'Falha", 'X')), `${f}: catch-all genérico`);
  }
});

test('M6 — checkout valida returnUrl contra open redirect', () => {
  const src = read('app/api/billing/checkout/route.ts');
  assert.ok(src.includes('safeReturnUrl'), 'returnUrl validada');
  assert.ok(src.includes("startsWith('/')") && src.includes("startsWith('//')"), 'só caminho interno');
});

test('M6 — health checks existem e são seguros', () => {
  assert.ok(exists('app/api/health/route.ts'), 'liveness existe');
  assert.ok(exists('app/api/health/ready/route.ts'), 'readiness existe');
  const live = read('app/api/health/route.ts');
  assert.ok(!/supabase|SUPABASE|SECRET|TOKEN/i.test(live), 'liveness sem dependências');
  const ready = read('app/api/health/ready/route.ts');
  assert.ok(ready.includes('503'), 'degraded retorna 503');
  assert.ok(!/SERVICE_ROLE|SECRET.*=|TOKEN.*=/.test(ready), 'readiness sem segredos');
});

test('M6 — correlation ID propaga nas rotas de inteligência', () => {
  for (const f of ['app/api/olho/ask/route.ts', 'app/api/olho/insights/route.ts']) {
    const src = read(f);
    assert.ok(src.includes('getRequestId'), `${f}: extrai requestId`);
    assert.ok(src.includes('x-request-id') || src.includes('REQUEST_ID_HEADER'), `${f}: devolve requestId`);
    assert.ok(src.includes('requestId'), `${f}: audita com requestId`);
  }
  const corr = read('lib/observability/correlation.ts');
  assert.ok(corr.includes('randomUUID'), 'gera ID quando ausente');
});

test('M6 — observabilidade sem dados sensíveis', () => {
  const src = read('lib/observability/log.ts');
  const iface = src.slice(src.indexOf('interface OpsEvent'), src.indexOf('}', src.indexOf('durationMs')) + 1);
  assert.ok(!/password|secret|token|prompt|sql|email|body/i.test(iface), 'campos do evento sem dados sensíveis');
  assert.ok(iface.includes('requestId') && iface.includes('tenantId'), 'contexto mínimo presente');
});

test('M6 — CI com gates mínimos existe', () => {
  assert.ok(exists('.github/workflows/ci.yml'), 'workflow existe');
  const ci = read('.github/workflows/ci.yml');
  for (const gate of ['type-check', '--test', 'build']) {
    assert.ok(ci.includes(gate), `gate ${gate}`);
  }
});

test('M6 — autonoma segue bloqueada em produção', () => {
  const src = read('app/api/autonoma/route.ts');
  assert.ok(src.includes("NODE_ENV") && src.includes('403'), 'gate mantido');
});
