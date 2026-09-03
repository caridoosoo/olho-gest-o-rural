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
        <span className="text-[10px] text-[var(--olho-pine-700)]">Cabeças no pasto</span>
      </div>

      {/* Matrizes */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Matrizes
          </span>
          <Heart className="h-4 w-4 text-[var(--olho-clay-600)]" />
        </div>
        <div className="mt-2 text-2xl font-semibold text-[var(--olho-clay-600)]">
          {matrizes}
        </div>
        <span className="text-[10px] text-[var(--olho-pine-700)]">Vacas e novilhas</span>
      </div>

      {/* Touros */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Touros
          </span>
          <Shield className="h-4 w-4 text-[var(--olho-sky-600)]" />
        </div>
        <div className="mt-2 text-2xl font-semibold text-[var(--olho-sky-600)]">
          {bulls}
        </div>
        <span className="text-[10px] text-[var(--olho-pine-700)]">Reprodutores</span>
      </div>

      {/* Bezerros */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Bezerros(as)
          </span>
          <Sparkles className="h-4 w-4 text-[var(--olho-amber-500)]" />
        </div>
        <div className="mt-2 text-2xl font-semibold text-[var(--olho-amber-500)]">
          {calves}
        </div>
        <span className="text-[10px] text-[var(--olho-pine-700)]">Criação jovem</span>
      </div>

      {/* Peso Médio */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Peso médio
          </span>
          <Scale className="h-4 w-4 text-[var(--olho-sage-500)]" />
        </div>
        <div className="mt-2 text-2xl font-semibold text-[var(--olho-pine-700)]">
          {averageWeightKg} <span className="text-xs font-normal">kg</span>
        </div>
        <span className="text-[10px] text-[var(--olho-pine-700)]">Média pesagens</span>
      </div>

      {/* Taxa de Lotação */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Taxa lotação
          </span>
          <Gauge className="h-4 w-4 text-[var(--olho-sky-600)]" />
        </div>
        <div className="mt-2 text-2xl font-semibold text-[var(--olho-ink-900)]">
          {stockingRateUA} <span className="text-xs font-normal">UA/ha</span>
        </div>
        <span className="text-[10px] text-[var(--olho-pine-700)]">Pressão pastagem</span>
      </div>
    </div>
  );
}
