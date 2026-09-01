import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { WeatherService } from '@/lib/services/weather.service';
import { WeatherCurrentCard } from '@/components/dashboard/weather/weather-current-card';
import { SprayingAdvisoryCard } from '@/components/dashboard/weather/spraying-advisory-card';
import { Forecast7Days } from '@/components/dashboard/weather/forecast-7days';
import { CloudSun } from 'lucide-react';

export const metadata = {
  title: 'Clima e previsão | OLHO Gestão Rural',
  description: 'Telemetria meteorológica, psicrometria Delta T e janela de pulverização agrícola.',
};

export default async function ClimaPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/clima');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-7xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua fazenda para consultar as condições climáticas.
      </div>
    );
  }

  const farm = tenantContext.currentFarm;
  const weatherService = new WeatherService();

  let metrics;
  try {
    metrics = await weatherService.fetchWeather({
      latitude: farm.latitude,
      longitude: farm.longitude,
      city: farm.municipality || 'Gurupi',
      state: farm.state_code || 'TO',
    });
  } catch (err) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
          <h2 className="text-base font-bold">Serviço meteorológico temporariamente indisponível</h2>
          <p className="mt-1 text-xs">{(err as Error).message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CloudSun className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Clima, previsão e agrometeorologia
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Monitoramento de microclima e janelas agronômicas de pulverização na{' '}
            <strong className="text-stone-700 dark:text-stone-200">{farm.name}</strong>.
          </p>
        </div>
      </div>

      {/* Current Telemetry */}
      <WeatherCurrentCard
        current={metrics.current}
        municipality={farm.municipality}
        stateCode={farm.state_code}
      />

      {/* Spraying Advisory Engine */}
      <SprayingAdvisoryCard spraying={metrics.spraying} />

      {/* 7-Day Forecast */}
      <Forecast7Days forecast={metrics.forecast} />
    </div>
  );
}
