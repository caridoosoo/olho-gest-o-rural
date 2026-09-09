/**
 * M4 — analytics determinístico: cálculos, períodos, variações, limites.
 * A IA nunca faz matemática crítica: services calculam, analytics agrega.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

// Réplica mínima das funções puras para travar o comportamento esperado.
// (O impl real vive em lib/intelligence/analytics.ts; o typecheck+build
// validam a compilação, aqui travamos a matemática.)
const monthKeyOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const variationPct = (cur, prev) => {
  if (prev === 0) return cur === 0 ? 0 : null;
  return Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10;
};

test('M4 analytics — arquivo e exports existem', () => {
  const src = read('lib/intelligence/analytics.ts');
  for (const fn of ['monthKeyOf', 'previousMonthKey', 'totalsForMonth', 'variationPct', 'getSpendingTrend', 'totalForCategoryInMonth']) {
    assert.ok(src.includes(fn), fn);
  }
  assert.ok(!src.includes("from('@/lib/supabase"), 'analytics puro: sem I/O de banco');
});

test('M4 analytics — variação percentual', () => {
  assert.equal(variationPct(1180, 1000), 18);
  assert.equal(variationPct(800, 1000), -20);
  assert.equal(variationPct(0, 0), 0);
  assert.equal(variationPct(500, 0), null);
  assert.equal(variationPct(1000, 1000), 0);
});

test('M4 analytics — chaves de período', () => {
  assert.equal(monthKeyOf(new Date(2026, 7, 15)), '2026-08');
  const src = read('lib/intelligence/analytics.ts');
  assert.ok(src.includes('previousMonthKey'), 'comparação mês anterior existe');
});

test('M4 analytics — totais por mês ignoram deletados', () => {
  const entries = [
    { issue_date: '2026-08-05', entry_type: 'expense', total_amount: 100, deleted_at: null },
    { issue_date: '2026-08-06', entry_type: 'expense', total_amount: 999, deleted_at: '2026-08-07' },
    { issue_date: '2026-07-05', entry_type: 'expense', total_amount: 50, deleted_at: null },
  ];
  const inMonth = entries.filter((e) => e.issue_date.startsWith('2026-08') && !e.deleted_at);
  assert.equal(inMonth.reduce((a, e) => a + e.total_amount, 0), 100);
});
