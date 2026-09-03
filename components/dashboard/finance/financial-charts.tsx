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
      <div className="olho-surface p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">
              Fluxo mensal (Receitas vs Despesas)
            </h3>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-olho-pine-700" />
              <span className="text-muted-foreground">Receitas</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-olho-clay-600" />
              <span className="text-muted-foreground">Despesas</span>
            </div>
          </div>
        </div>

        {monthlyFlow.length === 0 ? (
          <div className="flex h-56 items-center justify-center text-xs text-muted-foreground">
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
                      className="w-3.5 rounded-t-md bg-olho-pine-700 transition-all hover:bg-olho-pine-600 sm:w-4"
                    />
                    {/* Expense Bar */}
                    <div
                      style={{ height: `${Math.max(4, expHeight)}px` }}
                      title={`Despesa: ${formatarMoeda(m.expense)}`}
                      className="w-3.5 rounded-t-md bg-olho-clay-600 transition-all hover:opacity-85 sm:w-4"
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-muted-foreground whitespace-nowrap">
                    {m.monthName}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Category Expense Distribution */}
      <div className="olho-surface p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <PieChart className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">
              Distribuição por centro de custo
            </h3>
          </div>
          <span className="text-xs text-muted-foreground">
            Total: {formatarMoeda(totalExpenses)}
          </span>
        </div>

        {topCategories.length === 0 ? (
          <div className="flex h-56 items-center justify-center text-xs text-muted-foreground">
            Nenhuma despesa categorizada até o momento.
          </div>
        ) : (
          <div className="mt-4 space-y-3.5 max-h-64 overflow-y-auto pr-1">
            {topCategories.slice(0, 6).map((cat, idx) => {
              const colors = [
                'bg-olho-pine-700',
                'bg-olho-sky-600',
                'bg-olho-amber-500',
                'bg-olho-clay-600',
                'bg-olho-ink-600',
                'bg-olho-sage-500',
              ];
              const color = colors[idx % colors.length];

              return (
                <div key={cat.category_id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-foreground truncate pr-2">
                      {cat.category_name}
                    </span>
                    <span className="text-muted-foreground whitespace-nowrap">
                      {formatarMoeda(cat.total)} ({cat.percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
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
