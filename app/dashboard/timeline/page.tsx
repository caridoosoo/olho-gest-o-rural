import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { HerdService } from '@/lib/services/herd.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { TimelineFeed } from '@/components/dashboard/timeline/timeline-feed';
import { History } from 'lucide-react';

export const metadata = {
  title: 'Linha do tempo operacional | OLHO Gestão Rural',
  description: 'Feed cronológico integrado de lançamentos financeiros, manejo de rebanho e certidões.',
};

export default async function TimelinePage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/timeline');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-5xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua fazenda para visualizar a linha do tempo.
      </div>
    );
  }

  const farmId = tenantContext.currentFarm.id;
  const financeService = new FinanceService(supabase);
  const herdService = new HerdService(supabase);
  const documentsService = new DocumentsService(supabase);

  const [financialEntries, animals, documents] = await Promise.all([
    financeService.loadFinancialLedger(farmId),
    herdService.loadHerd(farmId),
    documentsService.loadDocuments(farmId),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <History className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Linha do tempo operacional
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Registro unificado em ordem cronológica de notas fiscais, zootecnia e documentos na{' '}
            <strong className="text-stone-700 dark:text-stone-200">{tenantContext.currentFarm.name}</strong>.
          </p>
        </div>
      </div>

      <TimelineFeed
        financialEntries={financialEntries}
        animals={animals}
        documents={documents}
      />
    </div>
  );
}
