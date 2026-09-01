'use client';

import React from 'react';
import type { HerdMetrics } from '@/types/herd.types';
import { Beef, Heart, Shield, Sparkles, Scale, Gauge } from 'lucide-react';

interface HerdKPICardsProps {
  metrics: HerdMetrics;
}

export function HerdKPICards({ metrics }: HerdKPICardsProps) {
  const { totalActive, matrizes, bulls, calves, averageWeightKg, stockingRateUA } = metrics;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {/* Total Ativo */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Total ativos
          </span>
          <Beef className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="mt-2 text-2xl font-black text-stone-900 dark:text-white">
          {totalActive}
        </div>
        <span className="text-[10px] text-stone-400">Cabeças no pasto</span>
      </div>

      {/* Matrizes */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Matrizes
          </span>
          <Heart className="h-4 w-4 text-rose-500" />
        </div>
        <div className="mt-2 text-2xl font-black text-rose-600 dark:text-rose-400">
          {matrizes}
        </div>
        <span className="text-[10px] text-stone-400">Vacas e novilhas</span>
      </div>

      {/* Touros */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Touros
          </span>
          <Shield className="h-4 w-4 text-blue-500" />
        </div>
        <div className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400">
          {bulls}
        </div>
        <span className="text-[10px] text-stone-400">Reprodutores</span>
      </div>

      {/* Bezerros */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Bezerros(as)
          </span>
          <Sparkles className="h-4 w-4 text-amber-500" />
        </div>
        <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
          {calves}
        </div>
        <span className="text-[10px] text-stone-400">Criação jovem</span>
      </div>

      {/* Peso Médio */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Peso médio
          </span>
          <Scale className="h-4 w-4 text-teal-500" />
        </div>
        <div className="mt-2 text-2xl font-black text-teal-600 dark:text-teal-400">
          {averageWeightKg} <span className="text-xs font-normal">kg</span>
        </div>
        <span className="text-[10px] text-stone-400">Média pesagens</span>
      </div>

      {/* Taxa de Lotação */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Taxa lotação
          </span>
          <Gauge className="h-4 w-4 text-purple-500" />
        </div>
        <div className="mt-2 text-2xl font-black text-purple-600 dark:text-purple-400">
          {stockingRateUA} <span className="text-xs font-normal">UA/ha</span>
        </div>
        <span className="text-[10px] text-stone-400">Pressão pastagem</span>
      </div>
    </div>
  );
}
