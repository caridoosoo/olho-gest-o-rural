import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { HerdService } from '@/lib/services/herd.service';
import { HerdKPICards } from '@/components/dashboard/herd/herd-kpi-cards';
import { AnimalTable } from '@/components/dashboard/herd/animal-table';
import { Beef } from 'lucide-react';

export const metadata = {
  title: 'Rebanho bovino e zootecnia | OLHO Gestão Rural',
  description: 'Controle individual de animais, categorias zootécnicas e taxa de lotação por hectare.',
};

export default async function RebanhoPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/rebanho');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-7xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua fazenda para gerenciar o rebanho.
      </div>
    );
  }

  const farm = tenantContext.currentFarm;
  const herdService = new HerdService(supabase);

  const animals = await herdService.loadHerd(farm.id);
  const metrics = herdService.calculateHerdMetrics(animals, farm.pasture_hectares ?? farm.area_hectares);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Beef className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Controle do rebanho bovino e zootecnia
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Registro individual por brinco, categorias, peso e taxa de lotação na{' '}
            <strong className="text-stone-700 dark:text-stone-200">{farm.name}</strong>.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <HerdKPICards metrics={metrics} />

      {/* Animal Table */}
      <AnimalTable farmId={farm.id} initialAnimals={animals} />
    </div>
  );
}
