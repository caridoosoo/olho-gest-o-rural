import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { InvoicePageClient } from '@/components/dashboard/finance/invoice-page-client';
import { Receipt } from 'lucide-react';

export const metadata = {
  title: 'Lançar nota fiscal | OLHO Gestão Rural',
  description: 'Importação automática de notas fiscais XML/PDF e auto-classificação contábil.',
};

export default async function LancarNFPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/lancar-nf');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-5xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua fazenda nas configurações para continuar.
      </div>
    );
  }

  const financeService = new FinanceService(supabase);
  const categories = await financeService.loadCategoriesAndCustomItems(tenantContext.currentFarm.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Receipt className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Lançar nota fiscal
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Importe o XML da SEFAZ para auto-preenchimento ou registre despesas e receitas manuais na{' '}
            <strong className="text-stone-700 dark:text-stone-200">{tenantContext.currentFarm.name}</strong>.
          </p>
        </div>
      </div>

      <InvoicePageClient
        farmId={tenantContext.currentFarm.id}
        categories={categories}
      />
    </div>
  );
}
