'use client';

import React from 'react';
import { formatarMoeda } from '@/lib/utils/formatters';
import type { FinancialSummary } from '@/types/finance.types';
import { TrendingUp, TrendingDown, DollarSign, PieChart } from 'lucide-react';

interface FinancialSummaryCardsProps {
  summary: FinancialSummary;
}

export function FinancialSummaryCards({ summary }: FinancialSummaryCardsProps) {
  const { totalRevenue, totalExpenses, netResult } = summary;
  const marginPercentage =
    totalRevenue > 0 ? ((netResult / totalRevenue) * 100).toFixed(1) : '0.0';

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Total Receitas */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Total receitas
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          <span className="text-xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 sm:text-2xl">
            {formatarMoeda(totalRevenue)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
          Entradas operacionais acumuladas
        </p>
      </div>

      {/* Total Despesas */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Total despesas
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">
            <TrendingDown className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          <span className="text-xl font-extrabold tracking-tight text-red-600 dark:text-red-400 sm:text-2xl">
            {formatarMoeda(totalExpenses)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
          Custos e insumos da safra
        </p>
      </div>

      {/* Resultado Líquido */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Resultado líquido
          </span>
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-xl ${
              netResult >= 0
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
            }`}
          >
            <DollarSign className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          <span
            className={`text-xl font-extrabold tracking-tight sm:text-2xl ${
              netResult >= 0
                ? 'text-stone-900 dark:text-white'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatarMoeda(netResult)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
          Saldo financeiro consolidado
        </p>
      </div>

      {/* Margem Operacional */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Margem sobre receita
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <PieChart className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          <span className="text-xl font-extrabold tracking-tight text-amber-600 dark:text-amber-400 sm:text-2xl">
            {marginPercentage}%
          </span>
        </div>
        <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
          Eficiência operacional da propriedade
        </p>
      </div>
    </div>
  );
}
