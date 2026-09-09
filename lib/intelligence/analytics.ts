/**
 * OLHO M4 — Analytics determinístico.
 * A IA nunca faz matemática financeira crítica: os services calculam,
 * esta camada agrega e compara. Funções puras, testáveis, sem I/O.
 */
import type { FinancialEntry } from '@/types/finance.types';
import type { PeriodTotals, SpendingTrend } from '@/types/intelligence.types';

export function monthKeyOf(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function previousMonthKey(key: string): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return monthKeyOf(d);
}

export function monthLabelPtBr(key: string): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  const s = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function totalsForMonth(entries: FinancialEntry[], key: string): PeriodTotals {
  let revenue = 0;
  let expenses = 0;
  let count = 0;
  for (const e of entries) {
    if (!e.issue_date || !e.issue_date.startsWith(key)) continue;
    if (e.deleted_at) continue;
    const v = Number(e.total_amount) || 0;
    count += 1;
    if (e.entry_type === 'revenue') revenue += v;
    else expenses += v;
  }
  return { key, label: monthLabelPtBr(key), revenue, expenses, net: revenue - expenses, count };
}

export function variationPct(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}

export function topExpenseCategories(
  entries: FinancialEntry[],
  key: string,
  limit = 5
): { category_id: string; category_name: string; total: number; percentage: number }[] {
  const map = new Map<string, { name: string; total: number }>();
  let total = 0;
  for (const e of entries) {
    if (!e.issue_date || !e.issue_date.startsWith(key)) continue;
    if (e.entry_type !== 'expense' || e.deleted_at) continue;
    const v = Number(e.total_amount) || 0;
    total += v;
    const id = e.category_id || 'outros';
    const name = e.category_name || 'Despesas gerais';
    const cur = map.get(id) || { name, total: 0 };
    cur.total += v;
    map.set(id, cur);
  }
  return [...map.entries()]
    .map(([category_id, d]) => ({
      category_id,
      category_name: d.name,
      total: Math.round(d.total * 100) / 100,
      percentage: total > 0 ? Math.round((d.total / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

/** Categorias com participação desproporcional recente (heurística simples e explicável). */
export function outlierCategories(
  entries: FinancialEntry[],
  key: string
): { category_id: string; category_name: string; total: number }[] {
  const tops = topExpenseCategories(entries, key, 8);
  return tops.filter((c) => c.percentage >= 35).map((c) => ({
    category_id: c.category_id,
    category_name: c.category_name,
    total: c.total,
  }));
}

export function getSpendingTrend(entries: FinancialEntry[], now = new Date()): SpendingTrend {
  const curKey = monthKeyOf(now);
  const prevKey = previousMonthKey(curKey);
  const current = totalsForMonth(entries, curKey);
  const previous = totalsForMonth(entries, prevKey);
  return {
    current,
    previous,
    variationPct: variationPct(current.expenses, previous.expenses),
    topCategories: topExpenseCategories(entries, curKey),
    outlierCategories: outlierCategories(entries, curKey),
  };
}

export function totalForCategoryInMonth(
  entries: FinancialEntry[],
  key: string,
  needle: string
): { total: number; count: number; matchedName: string | null } {
  const n = needle.toLowerCase();
  let total = 0;
  let count = 0;
  let matchedName: string | null = null;
  for (const e of entries) {
    if (!e.issue_date || !e.issue_date.startsWith(key)) continue;
    if (e.entry_type !== 'expense' || e.deleted_at) continue;
    const hay = `${e.category_name || ''} ${e.category_item_name || ''} ${e.description || ''}`.toLowerCase();
    if (hay.includes(n)) {
      total += Number(e.total_amount) || 0;
      count += 1;
      matchedName = e.category_name || matchedName;
    }
  }
  return { total: Math.round(total * 100) / 100, count, matchedName };
}
