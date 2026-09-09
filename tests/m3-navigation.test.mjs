/**
 * M3 — navegação: 4 áreas, sem IA como aba, rotas protegidas, destino pós-login.
 * Contratos estáticos sobre o código (sem mocks, sem render).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');

test('M3 navigation', () => {
  const nav = read('../lib/product/nav.ts');

  // 4 áreas, exatamente estes ids/hrefs/labels
  for (const [id, label, href] of [
    ['inicio', 'Início', '/inicio'],
    ['fazenda', 'Fazenda', '/fazenda'],
    ['movimentacoes', 'Movimentações', '/movimentacoes'],
    ['mais', 'Mais', '/mais'],
  ]) {
    assert.ok(nav.includes(`id: '${id}'`), id);
    assert.ok(nav.includes(`href: '${href}'`), href);
    assert.ok(nav.includes(`label: '${label}'`), label);
  }

  // sem IA/Copilot como item de navegação
  assert.ok(!/id:\s*'(ia|copilot|inteligencia|ai)'/.test(nav), 'sem aba de IA');
  assert.ok(!nav.toLowerCase().includes('copilot'), 'copilot fora da navegação');

  // páginas existem e usam o shell do produto
  for (const page of ['inicio', 'fazenda', 'movimentacoes', 'mais']) {
    const src = read(`../app/(produto)/${page}/page.tsx`);
    assert.ok(src.length > 500, `${page} tem conteúdo real`);
  }
  const layout = read('../app/(produto)/layout.tsx');
  assert.ok(layout.includes('ProductShell'), 'layout usa o shell do produto');
  assert.ok(layout.includes("redirect('/login')"), 'layout protege sem sessão');

  // middleware protege as 4 rotas; logado cai no Início
  const mw = read('../lib/supabase/middleware.ts');
  for (const p of ['/inicio', '/fazenda', '/movimentacoes', '/mais']) {
    assert.ok(mw.includes(`'${p}'`), `middleware protege ${p}`);
  }
  assert.ok(mw.includes("pathname = '/inicio'"), 'pós-login padrão é o Início');

  // shell: 4 destinos, sem sidebar gigante, sem IA
  const shell = read('../components/product/product-shell.tsx');
  assert.ok(shell.includes('PRODUCT_NAV'), 'shell dirigido pela definição única');
  assert.ok(!shell.toLowerCase().includes('copilot'));
  assert.ok(shell.includes('aria-current'), 'aba ativa anunciada');
  assert.ok(shell.includes('Pular para o conteúdo'), 'skip link');
});
