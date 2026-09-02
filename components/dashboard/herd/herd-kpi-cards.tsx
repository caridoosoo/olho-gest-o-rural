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
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Total ativos
          </span>
          <Beef className="h-4 w-4 text-primary" />
        </div>
          <div className="mt-2 text-2xl font-semibold text-foreground">
          {totalActive}
        </div>
        <span className="text-[10px] text-stone-400">Cabeças no pasto</span>
      </div>

      {/* Matrizes */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Matrizes
          </span>
          <Heart className="h-4 w-4 text-rose-500" />
        </div>
        <div className="mt-2 text-2xl font-semibold text-rose-700">
          {matrizes}
        </div>
        <span className="text-[10px] text-stone-400">Vacas e novilhas</span>
      </div>

      {/* Touros */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Touros
          </span>
          <Shield className="h-4 w-4 text-blue-500" />
        </div>
        <div className="mt-2 text-2xl font-semibold text-sky-700">
          {bulls}
        </div>
        <span className="text-[10px] text-stone-400">Reprodutores</span>
      </div>

      {/* Bezerros */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Bezerros(as)
          </span>
          <Sparkles className="h-4 w-4 text-amber-500" />
        </div>
        <div className="mt-2 text-2xl font-semibold text-amber-700">
          {calves}
        </div>
        <span className="text-[10px] text-stone-400">Criação jovem</span>
      </div>

      {/* Peso Médio */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Peso médio
          </span>
          <Scale className="h-4 w-4 text-teal-500" />
        </div>
        <div className="mt-2 text-2xl font-semibold text-teal-700">
          {averageWeightKg} <span className="text-xs font-normal">kg</span>
        </div>
        <span className="text-[10px] text-stone-400">Média pesagens</span>
      </div>

      {/* Taxa de Lotação */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Taxa lotação
          </span>
          <Gauge className="h-4 w-4 text-purple-500" />
        </div>
        <div className="mt-2 text-2xl font-semibold text-violet-700">
          {stockingRateUA} <span className="text-xs font-normal">UA/ha</span>
        </div>
        <span className="text-[10px] text-stone-400">Pressão pastagem</span>
      </div>
    </div>
  );
}
