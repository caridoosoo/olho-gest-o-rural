'use client';

import React from 'react';
import { TrendingUp, Beef, CloudSun, ShieldCheck, ArrowUpRight, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const HeroStatsPreview: React.FC = () => {
  return (
    <div className="relative w-full max-w-5xl mx-auto mt-12 lg:mt-16">
      {/* Glow Backdrop */}
      <div className="absolute -inset-1.5 bg-gradient-to-r from-[var(--color-verde-600)]/20 via-[var(--color-dourado-500)]/15 to-[var(--color-terra-500)]/20 rounded-3xl blur-xl opacity-75 dark:opacity-40" />

      {/* Main Container Card */}
      <div className="relative rounded-2xl bg-[var(--surface-card)] border border-[var(--color-creme-400)]/90 shadow-xl overflow-hidden dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)]">
        {/* Cockpit Window Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--color-creme-300)]/80 bg-[var(--surface-secondary)]/40 dark:bg-[var(--color-verde-950)]/60 dark:border-[var(--color-verde-850)]">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-400/80" />
            <div className="w-3 h-3 rounded-full bg-amber-400/80" />
            <div className="w-3 h-3 rounded-full bg-emerald-400/80" />
            <span className="text-xs font-semibold text-[var(--color-cinza-600)] dark:text-[var(--color-creme-300)] ml-2">
              Painel de comando • Fazenda Santa Fé (Safra 25/26)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="success" size="sm" dot>
              Telemetria ao vivo
            </Badge>
          </div>
        </div>

        {/* 4 Telemetry Metric Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-creme-300)]/80 dark:divide-[var(--color-verde-850)] p-4 sm:p-6 gap-4 sm:gap-0">
          {/* Card 1: Faturamento Safra */}
          <div className="sm:px-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]">
                Faturamento safra
              </span>
              <div className="w-7 h-7 rounded-lg bg-[var(--color-verde-50)] text-[var(--color-verde-700)] flex items-center justify-center dark:bg-[var(--color-verde-900)] dark:text-[var(--color-verde-300)]">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
              R$ 482.350,00
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--color-verde-700)] dark:text-[var(--color-verde-300)] font-semibold">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+18,4% vs safra anterior</span>
            </div>
          </div>

          {/* Card 2: Rebanho e Lotação */}
          <div className="sm:px-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]">
                Rebanho ativo
              </span>
              <div className="w-7 h-7 rounded-lg bg-[var(--color-terra-100)] text-[var(--color-terra-700)] flex items-center justify-center dark:bg-stone-900 dark:text-[var(--color-terra-300)]">
                <Beef className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
              1.420 <span className="text-sm font-normal text-[var(--color-cinza-500)]">cab</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--color-cinza-700)] dark:text-[var(--color-creme-300)] font-medium">
              <span>Taxa de lotação:</span>
              <span className="font-bold text-[var(--color-terra-600)] dark:text-[var(--color-terra-300)]">
                1,85 UA/ha
              </span>
            </div>
          </div>

          {/* Card 3: Clima e Pulverização */}
          <div className="sm:px-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]">
                Janela de pulverização
              </span>
              <div className="w-7 h-7 rounded-lg bg-[var(--color-info-50)] text-[var(--color-info-700)] flex items-center justify-center dark:bg-sky-950 dark:text-sky-300">
                <CloudSun className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-verde-700)] dark:text-[var(--color-verde-400)]">
              Condição ótima
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)] font-medium">
              <span>Delta T: 4,2°C</span>
              <span>•</span>
              <span>Vento: 7 km/h</span>
            </div>
          </div>

          {/* Card 4: Conformidade Legal */}
          <div className="sm:px-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]">
                Conformidade legal
              </span>
              <div className="w-7 h-7 rounded-lg bg-[var(--color-dourado-100)] text-[var(--color-dourado-900)] flex items-center justify-center dark:bg-amber-950 dark:text-amber-300">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
              100% regular
            </div>
            <div className="flex items-center gap-1 text-xs text-[var(--color-verde-700)] dark:text-[var(--color-verde-300)] font-semibold">
              <span>CAR, ITR e CCIR vigentes</span>
            </div>
          </div>
        </div>

        {/* Morning Brief Snippet Banner */}
        <div className="p-4 bg-[var(--surface-secondary)]/30 border-t border-[var(--color-creme-300)]/70 flex items-center justify-between flex-wrap gap-3 dark:bg-[var(--color-verde-950)]/40 dark:border-[var(--color-verde-850)]">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-[var(--color-verde-700)] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <p className="text-xs text-[var(--color-cinza-800)] dark:text-[var(--color-creme-100)] font-medium">
              <span className="font-semibold text-[var(--color-verde-800)] dark:text-[var(--color-verde-300)]">
                Copilot Agro:
              </span>{' '}
              Janela de pulverização favorável até às 11h. 3 faturas de defensivos lançadas via XML com sucesso.
            </p>
          </div>

          <span className="text-[11px] font-semibold text-[var(--color-terra-600)] dark:text-[var(--color-terra-300)]">
            Score da fazenda: 94/100
          </span>
        </div>
      </div>
    </div>
  );
};
