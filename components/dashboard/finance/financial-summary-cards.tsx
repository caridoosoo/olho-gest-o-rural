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
    <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
      {/* Total Receitas */}
      <div className="bg-card p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Total receitas
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          <span className="text-xl font-semibold tracking-tight text-primary sm:text-2xl">
            {formatarMoeda(totalRevenue)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Entradas operacionais acumuladas
        </p>
      </div>

      {/* Total Despesas */}
      <div className="bg-card p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Total despesas
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--olho-clay-600)]/10 text-[var(--olho-clay-600)]">
            <TrendingDown className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          <span className="text-xl font-semibold tracking-tight text-[var(--olho-clay-600)] sm:text-2xl">
            {formatarMoeda(totalExpenses)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Custos e insumos da safra
        </p>
      </div>

      {/* Resultado Líquido */}
      <div className="bg-card p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Resultado líquido
          </span>
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-xl ${
              netResult >= 0
                ? 'bg-primary/10 text-primary'
                : 'bg-[var(--olho-clay-600)]/10 text-[var(--olho-clay-600)]'
            }`}
          >
            <DollarSign className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          <span
            className={`text-xl font-extrabold tracking-tight sm:text-2xl ${
              netResult >= 0 ? 'text-foreground' : 'text-[var(--olho-clay-600)]'
            }`}
          >
            {formatarMoeda(netResult)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Saldo financeiro consolidado
        </p>
      </div>

      {/* Margem Operacional */}
      <div className="bg-card p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Margem sobre receita
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)]">
            <PieChart className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3">
          <span className="text-xl font-semibold tracking-tight text-[var(--olho-amber-500)] sm:text-2xl">
            {marginPercentage}%
          </span>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Eficiência operacional da propriedade
        </p>
      </div>
    </div>
  );
}
