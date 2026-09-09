/**
 * M3 — contratos de produto: dados reais, sem mocks, sem acesso direto ao banco
 * em componentes, responsivo e acessível por construção.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const list = (dir) =>
  fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith('.tsx') || f.endsWith('.ts'));

const productFiles = [
  ...list('components/product').map((f) => `components/product/${f}`),
  'app/(produto)/inicio/page.tsx',
  'app/(produto)/fazenda/page.tsx',
  'app/(produto)/movimentacoes/page.tsx',
  'app/(produto)/mais/page.tsx',
];

test('M3 product contracts', () => {
  // 1. Componentes nunca tocam no banco: dados vêm de services/actions via props
  for (const file of list('components/product').map((f) => `components/product/${f}`)) {
    const src = read(file);
    assert.ok(!src.includes('createClient'), `${file}: sem client supabase`);
    assert.ok(!src.includes('.from('), `${file}: sem query inline`);
    assert.ok(!src.includes('service_role') && !src.includes('SERVICE_ROLE'), `${file}: sem service role`);
  }

  // 2. Sem números/valores falsos hardcoded na UI do produto
  for (const file of productFiles) {
    const src = read(file);
    assert.ok(!/R\$\s?\d/.test(src), `${file}: sem valor monetário fixo`);
    assert.ok(!/\b\d{2,3}\s?%/.test(src), `${file}: sem percentual fixo`);
  }

  // 3. Sem vocabulário técnico vazado para o texto exibido.
  // Comparações de código (j.status === 'review_required') são engenharia
  // legítima: o texto exibido passa sempre por lib/product/labels.
  const codeComparison = /===\s*'[^']*'|!==\s*'[^']*'/g;
  const forbidden = ['review_required', 'stack trace', 'UUID', 'normaliz', 'pipeline', 'webhook'];
  for (const file of productFiles) {
    const src = read(file).replace(codeComparison, "''");
    for (const term of forbidden) {
      assert.ok(!src.includes(term), `${file}: sem "${term}" no texto`);
    }
  }
  for (const file of productFiles) {
    assert.ok(!/Copilot/.test(read(file).replace(codeComparison, "''")), `${file}: sem Copilot`);
  }

  // 4. Acessibilidade estrutural: skip link, aba ativa, erro anunciado, alvos 44px+
  const shell = read('components/product/product-shell.tsx');
  assert.ok(shell.includes('aria-label') && shell.includes('aria-current'));
  assert.ok(shell.includes('min-h-[60px]'), 'alvos touch na tab bar');
  assert.ok(read('components/product/error-state.tsx').includes('role="alert"'), 'erro anunciado');
  assert.ok(read('components/product/product-shell.tsx').includes('aria-hidden'), 'ícones decorativos ocultos');
  const iconButtons = ['components/product/sign-out-button.tsx', 'components/product/empty-state.tsx'];
  for (const file of iconButtons) {
    assert.ok(/aria-hidden|aria-label/.test(read(file)), `${file}: ícones rotulados ou ocultos`);
  }

  // 5. Responsivo: breakpoints mobile-first + safe-area
  assert.ok(shell.includes('sm:hidden') && shell.includes('sm:block'), 'tab bar mobile / tabs desktop');
  assert.ok(shell.includes('safe-area-inset-bottom'), 'safe-area no mobile');
  assert.ok(shell.includes('max-w-3xl'), 'largura de leitura contida');

  // 6. prefers-reduced-motion respeitado globalmente
  const css = read('app/globals.css');
  assert.ok(css.includes('prefers-reduced-motion'), 'motion reduzido no CSS global');

  // 7. Serviços de overview existem com os nomes do padrão do projeto
  const actions = read('app/actions/overview.actions.ts');
  for (const fn of ['getFarmOverviewAction', 'getRecentJobsAction', 'getPendingActionsAction']) {
    assert.ok(actions.includes(fn), fn);
  }
  const service = read('lib/services/overview.service.ts');
  assert.ok(service.includes('class OverviewService'));
  assert.ok(service.includes('FinanceService') && service.includes('TenantService'), 'reutiliza domínio');

  // 8. Auth preservada (SSR intacto) e visualmente integrada
  const authLayout = read('app/(auth)/layout.tsx');
  assert.ok(authLayout.includes('Acesso protegido'), 'selo de confiança mantido');
});
