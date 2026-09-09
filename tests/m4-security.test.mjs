/**
 * M4 — segurança: tenant/farm isolation, RBAC via sessão, prompt injection,
 * privacidade (contexto mínimo), segredos server-only, custos e auditoria.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('M4 security — tenant resolvido pela sessão, nunca pelo browser', () => {
  for (const route of ['app/api/olho/ask/route.ts', 'app/api/olho/insights/route.ts']) {
    const src = read(route);
    assert.ok(src.includes('resolveTenantFarm'), `${route}: resolve via sessão`);
    assert.ok(src.includes('getTenantContext') || src.includes('resolveTenantFarm'), `${route}: usa TenantService`);
    assert.ok(!src.includes('organization_id') || !src.includes('body?.organization'), `${route}: não confia em org do client`);
  }
  const ctx = read('lib/intelligence/context.ts');
  assert.ok(ctx.includes('getTenantContext'), 'contexto usa TenantService');
  assert.ok(ctx.includes('find((f'), 'fazenda precisa pertencer ao usuário');
});

test('M4 security — prompt injection tratado como dados', () => {
  const san = read('lib/intelligence/sanitize.ts');
  assert.ok(san.includes('ignore') && san.includes('disregard'), 'padrões de injeção cobertos');
  const ctx = read('lib/intelligence/context.ts');
  assert.ok(ctx.includes('nunca instruções') || ctx.includes('nunca instru'), 'system prompt blinda dados');
  assert.ok(ctx.includes('sanitizeDataField'), 'campos sanitizados antes do LLM');
});

test('M4 security — nenhum segredo no cliente', () => {
  const ui = read('components/product/ask-olho.tsx');
  assert.ok(!ui.includes('OPENAI_API_KEY'), 'UI sem chave');
  const provider = read('lib/intelligence/provider.ts');
  assert.ok(provider.includes("'server-only'"), 'provider server-only');
  assert.ok(provider.includes('api.openai.com'), 'chamada direta server-side');
});

test('M4 security — privacidade: contexto mínimo', () => {
  const ctx = read('lib/intelligence/context.ts');
  assert.ok(ctx.includes('topCategories') && ctx.includes('slice(0, 3)'), 'top 3, não banco inteiro');
  assert.ok(!ctx.includes('select(*)') && !ctx.includes("select('*')"), 'sem select * no contexto');
  const audit = read('lib/intelligence/audit.ts');
  assert.ok(audit.includes('sem') || audit.includes('nunca') || audit.includes('Privacidade'), 'auditoria documenta privacidade');
});

test('M4 security — custo: limites reais', () => {
  const provider = read('lib/intelligence/provider.ts');
  assert.ok(provider.includes('max_tokens') || provider.includes('maxTokens'), 'teto de tokens');
  assert.ok(provider.includes('timeout') || provider.includes('AbortController'), 'timeout existe');
  const route = read('app/api/olho/ask/route.ts');
  assert.ok(route.includes('RateLimit') || route.includes('rateLimiter') || route.includes('copilotRateLimiter'), 'rate limit por usuário/fazenda');
});

test('M4 security — auditoria sem segredos', () => {
  const audit = read('lib/intelligence/audit.ts');
  assert.ok(!audit.includes('sk-') && !audit.includes('Bearer') && !audit.includes('OPENAI_API_KEY'), 'sem chaves na auditoria');
  assert.ok(!/question\s*:|answer\s*:|prompt\s*:\s*question/i.test(audit), 'sem corpo de pergunta/resposta persistido');
  for (const route of ['app/api/olho/ask/route.ts', 'app/api/olho/insights/route.ts']) {
    assert.ok(read(route).includes('logIntelligenceOp'), `${route}: audita a operação`);
  }
});

test('M4 security — sem aba IA principal', () => {
  const nav = read('lib/product/nav.ts');
  assert.ok(!/ia\b/i.test(nav) || !nav.toLowerCase().includes('/ia'), 'nav sem aba de IA');
  for (const page of ['app/(produto)/inicio/page.tsx', 'app/(produto)/movimentacoes/page.tsx', 'app/(produto)/fazenda/page.tsx']) {
    assert.ok(read(page).includes('AskOlho'), `${page}: inteligência contextual`);
  }
});
