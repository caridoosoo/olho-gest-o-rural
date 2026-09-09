/**
 * M3 — estados de interface: loading, empty, populated, error, permission
 * denied; cópias humanas em pt-BR em todos os caminhos.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const PAGES = [
  'app/(produto)/inicio/page.tsx',
  'app/(produto)/fazenda/page.tsx',
  'app/(produto)/movimentacoes/page.tsx',
  'app/(produto)/mais/page.tsx',
];

test('M3 interface states', () => {
  for (const page of PAGES) {
    const src = read(page);
    if (page === 'app/(produto)/mais/page.tsx') {
      // Mais é índice de links: degradação graciosa sem dados (banner desliga)
      assert.ok(src.includes('?? false'), `${page}: degradação sem dados`);
      continue;
    }
    // loading (Suspense + skeleton com status acessível)
    assert.ok(src.includes('Suspense'), `${page}: suspense/loading`);
    // error humano
    assert.ok(src.includes('ErrorState'), `${page}: estado de erro`);
    // vazio real
    assert.ok(src.includes('EmptyState'), `${page}: estado vazio`);
  }

  // cópias humanas verificadas (pt-BR, sem tecnicismo)
  const inicio = read('app/(produto)/inicio/page.tsx');
  assert.ok(inicio.includes('Você ainda não tem movimentações registradas.'));
  assert.ok(!inicio.includes('mock') && !inicio.includes('Mock'));

  const mov = read('app/(produto)/movimentacoes/page.tsx');
  assert.ok(mov.includes('Precisam de você'));
  assert.ok(mov.includes('Nenhum documento recebido ainda.'));

  // permission denied: layouts redirecionam sem sessão (server-side)
  const layout = read('app/(produto)/layout.tsx');
  assert.ok(layout.includes("redirect('/login')"), 'sem sessão volta ao login');

  // componentes de estado existem e são reutilizáveis
  assert.ok(read('components/product/empty-state.tsx').includes('export function EmptyState'));
  assert.ok(read('components/product/error-state.tsx').includes('export function ErrorState'));

  // populated: páginas consomem actions reais (não dados locais)
  assert.ok(inicio.includes('getFarmOverviewAction'));
  assert.ok(mov.includes('getRecentJobsAction'));
  assert.ok(!/const (jobs|entries|overview) = \[/.test(inicio), 'sem arrays locais de dados');
  assert.ok(!/const (jobs|entries|overview) = \[/.test(mov), 'sem arrays locais de dados');
});
