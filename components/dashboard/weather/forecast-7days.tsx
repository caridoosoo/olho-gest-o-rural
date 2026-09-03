'use client';

import React from 'react';
import type { DailyForecast } from '@/types/weather.types';
import { formatarData } from '@/lib/utils/formatters';
import { Calendar, CloudRain, Sun, Cloud, CloudSun, CloudDrizzle, CloudLightning } from 'lucide-react';

interface Forecast7DaysProps {
  forecast: DailyForecast[];
}

export function Forecast7Days({ forecast }: Forecast7DaysProps) {
  const getRiskBadge = (risk: DailyForecast['sprayingRisk']) => {
    switch (risk) {
      case 'ideal':
        return <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold text-primary">Pulverização Ideal</span>;
      case 'moderado':
        return <span className="rounded-full bg-amber-100 border border-[var(--olho-amber-500)]/30 px-2 py-0.5 text-[9px] font-bold text-amber-900">Atenção</span>;
      case 'alto':
      case 'critico':
      default:
        return <span className="rounded-full bg-clay-100 border border-[var(--olho-clay-600)]/20 px-2 py-0.5 text-[9px] font-bold text-clay-900">Evitar</span>;
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center gap-2 border-b border-border pb-4">
        <Calendar className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">
          Previsão estendida para 7 dias & Janelas operacionais
        </h3>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {forecast.map((day) => (
          <div
            key={day.date}
            className="flex flex-col items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-center transition hover:border-primary hover:bg-card"
          >
            <div>
              <span className="text-xs font-semibold text-foreground">
                {day.weekday}
              </span>
              <p className="text-[10px] text-muted-foreground">
                {formatarData(day.date).slice(0, 5)}
              </p>
            </div>

            <div className="my-3 flex flex-col items-center">
              <div className="flex flex-col items-end gap-0.5 text-sm sm:flex-row sm:items-baseline sm:gap-2">
                <span className="font-semibold text-foreground">{day.tempMaxC}º</span>
                <span className="text-xs text-muted-foreground sm:text-sm">{day.tempMinC}º</span>
              </div>
            </div>

            <div className="space-y-1.5 w-full">
              <div className="flex items-center justify-center gap-1 text-[10px] text-[var(--olho-sky-600)]">
                <CloudRain className="h-3 w-3" />
                <span>{day.precipitationSumMm} mm</span>
              </div>
              <div className="flex justify-center">
                {getRiskBadge(day.sprayingRisk)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
