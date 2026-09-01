import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { HerdService } from '@/lib/services/herd.service';
import { SmartMapView } from '@/components/dashboard/smart-map/smart-map-view';
import { Map } from 'lucide-react';

export const metadata = {
  title: 'Mapa inteligente e piquetes | OLHO Gestão Rural',
  description: 'Topologia espacial de pastagens, rotação de piquetes e conformidade fundiária.',
};

export default async function SmartMapPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/smart-map');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-7xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua fazenda para acessar o mapa inteligente.
      </div>
    );
  }

  const farm = tenantContext.currentFarm;
  const herdService = new HerdService(supabase);
  const animals = await herdService.loadHerd(farm.id);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Map className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Mapa inteligente e manejo de piquetes
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Divisão de pastos, rotação de piquetes e cálculo de lotação instantânea na{' '}
            <strong className="text-stone-700 dark:text-stone-200">{farm.name}</strong>.
          </p>
        </div>
      </div>

      <SmartMapView farm={farm} animals={animals} />
    </div>
  );
}
