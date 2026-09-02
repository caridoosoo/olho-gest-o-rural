'use client';

import React from 'react';
import type { WeatherCurrent } from '@/types/weather.types';
import {
  Thermometer,
  Droplets,
  Wind,
  CloudRain,
  Compass,
  Activity,
  Sun,
  CloudSun,
} from 'lucide-react';

interface WeatherCurrentCardProps {
  current: WeatherCurrent;
  municipality?: string | null;
  stateCode?: string | null;
}

export function WeatherCurrentCard({
  current,
  municipality,
  stateCode,
}: WeatherCurrentCardProps) {
  const getThiLabel = (thi: number) => {
    if (thi < 72) return { label: 'Conforto térmico bovino', color: 'text-emerald-500' };
    if (thi <= 78) return { label: 'Alerta leve de estresse', color: 'text-amber-500' };
    if (thi <= 88) return { label: 'Estresse térmico moderado', color: 'text-orange-500' };
    return { label: 'Estresse calórico severo', color: 'text-red-500' };
  };

  const thiInfo = getThiLabel(current.thermalComfortIndex);

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Telemetria em tempo real
          </span>
          <h2 className="font-display text-xl font-semibold text-foreground">
            {municipality || 'Sede da Fazenda'}{stateCode ? `, ${stateCode}` : ''}
          </h2>
          <p className="text-xs text-muted-foreground">
            {current.weatherDescription} • Atualizado recentemente
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            {current.isDay ? <Sun className="h-8 w-8" /> : <CloudSun className="h-8 w-8" />}
          </div>
          <div>
            <div className="text-3xl font-semibold tracking-tight text-foreground">
              {current.temperatureC}°C
            </div>
            <span className="text-xs text-muted-foreground">
              Ponto de orvalho: {current.dewPointC}°C
            </span>
          </div>
        </div>
      </div>

      {/* Grid of Micro-sensors */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {/* Umidade Relativa */}
        <div className="rounded-xl border border-border bg-muted/30 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-stone-500">
            <Droplets className="h-4 w-4 text-blue-500" />
            <span>Umidade do ar</span>
          </div>
          <div className="mt-1 text-lg font-semibold text-foreground">
            {current.relativeHumidity}%
          </div>
        </div>

        {/* Velocidade do Vento */}
        <div className="rounded-xl border border-border bg-muted/30 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-stone-500">
            <Wind className="h-4 w-4 text-teal-500" />
            <span>Vento / Rajadas</span>
          </div>
          <div className="mt-1 text-lg font-semibold text-foreground">
            {current.windSpeedKmH} <span className="text-xs font-normal text-stone-500">km/h</span>{' '}
            <span className="text-xs text-stone-400">({current.windGustsKmH} km/h)</span>
          </div>
        </div>

        {/* Precipitação Atual */}
        <div className="rounded-xl border border-border bg-muted/30 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-stone-500">
            <CloudRain className="h-4 w-4 text-blue-600" />
            <span>Precipitação</span>
          </div>
          <div className="mt-1 text-lg font-semibold text-foreground">
            {current.precipitationMm} <span className="text-xs font-normal text-stone-500">mm</span>
          </div>
        </div>

        {/* Conforto Bovino (THI) */}
        <div className="rounded-xl border border-border bg-muted/30 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-stone-500">
            <Activity className="h-4 w-4 text-amber-500" />
            <span>Índice THI Rebanho</span>
          </div>
          <div className={`mt-1 text-sm font-bold ${thiInfo.color}`}>
            {current.thermalComfortIndex} • {thiInfo.label.split(' ')[0]}
          </div>
        </div>
      </div>
    </div>
  );
}
