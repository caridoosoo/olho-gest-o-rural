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
        return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">Pulverização Ideal</span>;
      case 'moderado':
        return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">Atenção</span>;
      case 'alto':
      case 'critico':
      default:
        return <span className="rounded-full bg-red-100 px-2 py-0.5 text-[9px] font-bold text-red-800 dark:bg-red-950/60 dark:text-red-300">Evitar</span>;
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
      <div className="flex items-center gap-2 border-b border-stone-200/80 pb-4 dark:border-stone-800">
        <Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        <h3 className="text-sm font-bold text-stone-900 dark:text-white">
          Previsão estendida para 7 dias & Janelas operacionais
        </h3>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {forecast.map((day) => (
          <div
            key={day.date}
            className="flex flex-col items-center justify-between rounded-xl border border-stone-100 bg-stone-50/70 p-3 text-center transition hover:border-emerald-500 hover:bg-white dark:border-stone-800 dark:bg-stone-800/40 dark:hover:border-emerald-500"
          >
            <div>
              <span className="text-xs font-bold text-stone-900 dark:text-white">
                {day.weekday}
              </span>
              <p className="text-[10px] text-stone-400">
                {formatarData(day.date).slice(0, 5)}
              </p>
            </div>

            <div className="my-3 flex flex-col items-center">
              <div className="flex flex-col items-end gap-0.5 text-sm sm:flex-row sm:items-baseline sm:gap-2">
                <span className="font-semibold text-stone-800 dark:text-stone-200">{day.tempMaxC}º</span>
                <span className="text-xs text-stone-400 sm:text-sm">{day.tempMinC}º</span>
              </div>
            </div>

            <div className="space-y-1.5 w-full">
              <div className="flex items-center justify-center gap-1 text-[10px] text-blue-600 dark:text-blue-400">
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
