import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { FinancialSummaryCards } from '@/components/dashboard/finance/financial-summary-cards';
import { FinancialCharts } from '@/components/dashboard/finance/financial-charts';
import { FinancialLedgerTable } from '@/components/dashboard/finance/financial-ledger-table';
import { TrendingUp } from 'lucide-react';

export const metadata = {
  title: 'Financeiro e balanço | OLHO Gestão Rural',
  description: 'Controle de receitas, despesas, fluxo de caixa e custos por categoria.',
};

export default async function FinanceiroPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/financeiro');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-7xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua fazenda para visualizar o balanço financeiro.
      </div>
    );
  }

  const financeService = new FinanceService(supabase);
  const farmId = tenantContext.currentFarm.id;

  const [summary, entries] = await Promise.all([
    financeService.getFinancialSummary(farmId),
    financeService.loadFinancialLedger(farmId),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <TrendingUp className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Financeiro e balanço
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Painel consolidado de fluxo de caixa, despesas operacionais e receitas na{' '}
            <strong className="text-stone-700 dark:text-stone-200">{tenantContext.currentFarm.name}</strong>.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <FinancialSummaryCards summary={summary} />

      {/* Charts */}
      <FinancialCharts summary={summary} />

      {/* Ledger Table */}
      <FinancialLedgerTable farmId={farmId} initialEntries={entries} />
    </div>
  );
}
