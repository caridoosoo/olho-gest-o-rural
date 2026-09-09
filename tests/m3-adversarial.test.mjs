/**
 * M3 — Adversarial gate (6 challengers): UX, Mobile, A11y, Multi-Tenant,
 * Data Integrity, Regression. Tenta quebrar a fundação de produto.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jobStatusLabel, sourceLabel } from '../lib/product/labels.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('M3 adversarial gate', () => {
  // 1. UX Challenger: complexidade e falsidade
  const nav = read('lib/product/nav.ts');
  assert.equal((nav.match(/href: '\//g) || []).length, 4, 'exatamente 4 áreas');
  assert.ok(!/dashboard/.test(nav), 'nova navegação não vaza o dashboard antigo');
  // nenhum número de vitrine em componentes de produto (tokens olho-* excluídos)
  const shell = read('components/product/product-shell.tsx');
  assert.ok(!/R\$/.test(shell), 'sem moeda no shell');
  const shellNums = shell.replace(/olho-[a-z]+-\d+/g, '').replace(/[a-z\-/:.()[\]]/gi, ' ');
  assert.ok(!/\d{5,}/.test(shellNums), 'sem números grandes fora de tokens');

  // 2. Mobile Challenger: tab bar real, alvos, safe-area, sem sidebar
  assert.ok(shell.includes('fixed') && shell.includes('sm:hidden'), 'tab bar fixa no mobile');
  assert.ok(!shell.toLowerCase().includes('sidebar'), 'sem sidebar');
  assert.ok(shell.includes('safe-area-inset-bottom'));

  // 3. Accessibility Challenger: foco visível, skip link, erro anunciado
  assert.ok(shell.includes('focus-visible:outline'), 'foco visível na navegação');
  assert.ok(shell.includes('Pular para o conteúdo'));
  assert.ok(read('components/product/error-state.tsx').includes('role="alert"'));

  // 4. Multi-Tenant Challenger: farm nunca vem da URL
  for (const page of ['inicio', 'fazenda', 'movimentacoes', 'mais']) {
    const src = read(`app/(produto)/${page}/page.tsx`);
    assert.ok(!src.includes('searchParams'), `${page}: sem farm via URL`);
    assert.ok(src.includes('getActiveFarm'), `${page}: contexto server-side`);
  }
  assert.ok(read('lib/product/server.ts').includes('olho_active_farm_id'), 'cookie de contexto');

  // 5. Data Integrity Challenger: rótulos cobrem todos os status do contrato
  for (const s of ['completed', 'review_required', 'failed', 'duplicate', 'received', 'processing']) {
    assert.ok(jobStatusLabel(s).length > 2, s);
  }
  for (const s of ['manual_xml', 'manual_excel', 'manual_csv', 'email', 'n8n']) {
    assert.ok(sourceLabel(s).length > 2, s);
  }
  // overview agrega em paralelo (sem N+1 na UI) e reutiliza domínio
  const svc = read('lib/services/overview.service.ts');
  assert.ok(svc.includes('Promise.all'), 'consultas agrupadas');
  assert.ok(!svc.includes('Math.random') && !svc.includes('faker'), 'sem dados sintéticos');

  // 6. Regression Challenger: backend e dashboard antigo intactos
  const mw = read('lib/supabase/middleware.ts');
  assert.ok(mw.includes("pathname.startsWith('/dashboard')"), 'dashboard segue protegido');
  assert.ok(read('components/auth/login-form.tsx').includes('/inicio'), 'landing pós-login é o produto');
  const dashPages = fs.readdirSync(path.join(root, 'app/dashboard')).length;
  assert.ok(dashPages >= 10, `dashboard antigo intacto (${dashPages} entradas)`);
  const hook = read('app/api/billing/webhook/route.ts');
  assert.ok(hook.includes('if (!webhookSecret)'), 'webhook M1 intacto');
  const upload = read('app/api/ingestion/upload/route.ts');
  assert.ok(upload.includes('resolveIngestionTenant'), 'upload M1 intacto');
});
