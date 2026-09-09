/**
 * M7 — experiência pública: posicionamento honesto, SEO, sem jargão,
 * sem números falsos, CTAs e auth integrados.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const exists = (p) => fs.existsSync(path.join(root, p));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('M7 — homepage com SEO fundamental pt-BR', () => {
  const src = read('app/page.tsx');
  assert.ok(src.includes('metadataBase'), 'canonical base');
  assert.ok(src.includes('alternates'), 'canonical');
  assert.ok(src.includes('openGraph'), 'Open Graph');
  assert.ok(src.includes('twitter'), 'social metadata');
  assert.ok(src.includes('pt_BR'), 'locale pt-BR');
  assert.ok(exists('app/sitemap.ts'), 'sitemap existe');
  assert.ok(exists('app/icon.svg'), 'favicon existe');
  const sitemap = read('app/sitemap.ts');
  assert.ok(!sitemap.includes('/dashboard') && !sitemap.includes('/api'), 'só rotas públicas');
  const robots = read('robots.txt');
  assert.ok(robots.includes('Allow: /$'), 'landing liberada');
  assert.ok(robots.includes('Disallow: /api/'), 'api bloqueada');
});

test('M7 — sem jargão técnico na landing', () => {
  const files = ['components/marketing/marketing-home.tsx', 'components/marketing/hero.tsx'];
  const codeCmp = /===\s*'[^']*'|!==\s*'[^']*'/g;
  for (const f of files) {
    const src = read(f).replace(codeCmp, "''");
    for (const term of ['webhook', 'checksum', 'pipeline', 'provider', 'n8n', 'RLS', 'API ']) {
      assert.ok(!src.includes(term), `${f}: sem "${term.trim()}"`);
    }
  }
});

test('M7 — sem números falsos nem depoimentos inventados', () => {
  const hero = read('components/marketing/hero-stats-preview.tsx');
  assert.ok(hero.includes('Sem números de demonstração'), 'aviso explícito');
  assert.ok(!/R\$\s?\d/.test(hero), 'sem valor monetário no preview');
  const testi = read('components/marketing/testimonials.tsx');
  assert.ok(/Ainda não há depoimentos/i.test(testi), 'sem depoimento inventado');
});

test('M7 — CTAs levam a cadastro/login reais', () => {
  const src = read('components/marketing/marketing-home.tsx');
  assert.ok(src.includes('href="/cadastro"'), 'CTA cadastro');
  assert.ok(src.includes('href="/login"'), 'CTA login');
});

test('M7 — auth integrada ao produto (sem outro produto)', () => {
  for (const f of ['app/(auth)/cadastro/page.tsx', 'app/(auth)/login/page.tsx']) {
    assert.ok(exists(f), f);
  }
  const actions = read('app/actions/auth.actions.ts');
  assert.ok(actions.includes("redirect('/inicio')"), 'pós-cadastro vai ao Início');
});

test('M7 — área privada não indexa via headers', () => {
  const src = read('next.config.ts');
  assert.ok(!src.includes("key: 'X-Robots-Tag',\n    value: 'noindex, nofollow',\n  },\n  {\n    key: 'Referrer-Policy'"), 'sem noindex global');
  for (const p of ['/dashboard/:path*', '/inicio/:path*', '/api/:path*', '/login']) {
    assert.ok(src.includes(p), `noindex em ${p}`);
  }
});

test('M7 — acessibilidade estrutural da landing', () => {
  const src = read('components/marketing/marketing-home.tsx');
  assert.ok(src.includes('<main>') && src.includes('<header') && src.includes('<footer'), 'landmarks');
  assert.ok(src.includes('aria-label="Navegação principal"'), 'nav rotulada');
  assert.ok(src.includes('aria-expanded'), 'menu mobile anunciado');
  assert.ok(src.includes('role="tablist"') && src.includes('aria-selected'), 'fluxos acessíveis');
  assert.ok(src.includes('min-h-11') || src.includes('min-h-12'), 'alvos touch');
});
