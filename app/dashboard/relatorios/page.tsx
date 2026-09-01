import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { ReportsView } from '@/components/dashboard/reports/reports-view';
import { FileSpreadsheet } from 'lucide-react';

export const metadata = {
  title: 'Relatórios fiscais e exportação | OLHO Gestão Rural',
  description: 'Geração de balanços por centro de custo e exportação de CSV seguro contra injeção.',
};

export default async function RelatoriosPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/relatorios');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-7xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua fazenda para gerar relatórios fiscais.
      </div>
    );
  }

  const financeService = new FinanceService(supabase);
  const farmId = tenantContext.currentFarm.id;

  const [entries, categories] = await Promise.all([
    financeService.loadFinancialLedger(farmId),
    financeService.loadCategoriesAndCustomItems(farmId),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Relatórios fiscais e exportação
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Filtros por período, apuração de despesas por centro de custo e exportação de planilhas para a{' '}
            <strong className="text-stone-700 dark:text-stone-200">{tenantContext.currentFarm.name}</strong>.
          </p>
        </div>
      </div>

      <ReportsView
        initialEntries={entries}
        categories={categories}
        farmName={tenantContext.currentFarm.name}
      />
    </div>
  );
}
