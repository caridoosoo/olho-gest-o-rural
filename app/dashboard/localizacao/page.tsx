import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { PropertyMetadataForm } from '@/components/dashboard/location/property-metadata-form';
import { MapPin } from 'lucide-react';

export const metadata = {
  title: 'Localização e sede | OLHO Gestão Rural',
  description: 'Cadastro fundiário, áreas produtivas e georreferenciamento por satélite.',
};

export default async function LocalizacaoPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/localizacao');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-5xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua fazenda para gerenciar localização e sede.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <MapPin className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Localização e sede da propriedade
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Gerencie coordenadas geodésicas, dimensões em hectares e dados registrais da{' '}
            <strong className="text-stone-700 dark:text-stone-200">{tenantContext.currentFarm.name}</strong>.
          </p>
        </div>
      </div>

      <PropertyMetadataForm farm={tenantContext.currentFarm} />
    </div>
  );
}
