'use client';

import React from 'react';
import { formatarMoeda } from '@/lib/utils/formatters';
import type { FinancialSummary } from '@/types/finance.types';
import { BarChart3, PieChart } from 'lucide-react';

interface FinancialChartsProps {
  summary: FinancialSummary;
}

export function FinancialCharts({ summary }: FinancialChartsProps) {
  const { monthlyFlow, topCategories, totalExpenses } = summary;

  // Compute max value for monthly bar scaling
  const maxMonthValue = Math.max(
    ...monthlyFlow.flatMap((m) => [m.revenue, m.expense]),
    1000
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Monthly Bar Flow Chart */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between border-b border-stone-200/80 pb-4 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-stone-900 dark:text-white">
              Fluxo mensal (Receitas vs Despesas)
            </h3>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span className="text-stone-600 dark:text-stone-300">Receitas</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              <span className="text-stone-600 dark:text-stone-300">Despesas</span>
            </div>
          </div>
        </div>

        {monthlyFlow.length === 0 ? (
          <div className="flex h-56 items-center justify-center text-xs text-stone-400">
            Nenhum lançamento registrado nos últimos meses.
          </div>
        ) : (
          <div className="mt-6 flex h-64 items-end gap-3 sm:gap-4 overflow-x-auto pb-2">
            {monthlyFlow.map((m) => {
              const revHeight = Math.round((m.revenue / maxMonthValue) * 180);
              const expHeight = Math.round((m.expense / maxMonthValue) * 180);

              return (
                <div key={m.month} className="flex flex-1 min-w-[48px] flex-col items-center gap-2">
                  <div className="flex w-full items-end justify-center gap-1.5 h-48">
                    {/* Revenue Bar */}
                    <div
                      style={{ height: `${Math.max(4, revHeight)}px` }}
                      title={`Receita: ${formatarMoeda(m.revenue)}`}
                      className="w-3.5 rounded-t-md bg-emerald-500 transition-all hover:bg-emerald-400 sm:w-4"
                    />
                    {/* Expense Bar */}
                    <div
                      style={{ height: `${Math.max(4, expHeight)}px` }}
                      title={`Despesa: ${formatarMoeda(m.expense)}`}
                      className="w-3.5 rounded-t-md bg-red-500 transition-all hover:bg-red-400 sm:w-4"
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-stone-500 dark:text-stone-400 whitespace-nowrap">
                    {m.monthName}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Category Expense Distribution */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between border-b border-stone-200/80 pb-4 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <PieChart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-stone-900 dark:text-white">
              Distribuição por centro de custo
            </h3>
          </div>
          <span className="text-xs text-stone-500">
            Total: {formatarMoeda(totalExpenses)}
          </span>
        </div>

        {topCategories.length === 0 ? (
          <div className="flex h-56 items-center justify-center text-xs text-stone-400">
            Nenhuma despesa categorizada até o momento.
          </div>
        ) : (
          <div className="mt-4 space-y-3.5 max-h-64 overflow-y-auto pr-1">
            {topCategories.slice(0, 6).map((cat, idx) => {
              const colors = [
                'bg-emerald-500',
                'bg-blue-500',
                'bg-amber-500',
                'bg-purple-500',
                'bg-rose-500',
                'bg-teal-500',
              ];
              const color = colors[idx % colors.length];

              return (
                <div key={cat.category_id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-stone-800 dark:text-stone-200 truncate pr-2">
                      {cat.category_name}
                    </span>
                    <span className="text-stone-600 dark:text-stone-400 whitespace-nowrap">
                      {formatarMoeda(cat.total)} ({cat.percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                    <div
                      style={{ width: `${Math.max(2, cat.percentage)}%` }}
                      className={`h-full rounded-full ${color}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
