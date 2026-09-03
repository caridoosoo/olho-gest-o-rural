'use client';

import React from 'react';
import Link from 'next/link';
import {
  Sparkles,
  CloudSun,
  TrendingUp,
  Beef,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from 'lucide-react';
import { formatarMoeda } from '@/lib/utils/formatters';
import type { MorningBrief } from '@/types/copilot.types';

interface MorningBriefCardProps {
  brief: MorningBrief;
  farmName?: string;
}

export function MorningBriefCard({ brief, farmName }: MorningBriefCardProps) {
  const {
    greeting,
    headline,
    healthScore,
    healthStatus,
    weatherHighlight,
    financialHighlight,
    herdHighlight,
    complianceHighlight,
    keyPriorities,
  } = brief;

  const dateFormatted = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const isSprayingFavorable = weatherHighlight.sprayingStatus === 'favoravel';
  const isCashflowPositive = financialHighlight.netResult >= 0;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 text-foreground shadow-sm sm:p-8">
      {/* Background Decorative Mesh & Glow */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-[var(--olho-amber-500)]/5 blur-3xl" />

      {/* Header Section */}
      <div className="relative z-10 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Morning Brief • Inteligência Operacional
            </span>
          </div>
          <h2 className="mt-2 text-xl font-black tracking-tight sm:text-2xl">
            {greeting}, {farmName || 'Produtor'}.
          </h2>
          <p className="mt-0.5 text-xs font-medium text-muted-foreground">
            {dateFormatted} • {headline}
          </p>
        </div>

        {/* Farm Health Score Gauge */}
        <div className="flex items-center gap-3 self-start rounded-2xl border border-border bg-muted/40 p-3 sm:self-auto">
          <div className="text-right">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Saúde da Fazenda
            </span>
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                healthStatus === 'excelente' || healthStatus === 'bom'
                  ? 'text-primary'
                  : healthStatus === 'atencao'
                  ? 'text-[var(--olho-amber-500)]'
                  : 'text-[var(--olho-clay-600)]'
              }`}
            >
              {healthStatus}
            </span>
          </div>

          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl border text-base font-black shadow-inner ${
              healthStatus === 'excelente' || healthStatus === 'bom'
                ? 'border-primary/40 bg-primary/10 text-primary'
                : healthStatus === 'atencao'
                ? 'border-[var(--olho-amber-500)]/30 bg-[var(--olho-amber-500)]/15 text-[var(--olho-amber-500)]'
                : 'border-[var(--olho-clay-600)]/30 bg-clay-100 text-clay-900'
            }`}
          >
            {healthScore}
          </div>
        </div>
      </div>

      {/* 3-Column Multi-Domain Telemetry Digest */}
      <div className="relative z-10 mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Column 1: Weather & Spraying Window */}
        <Link
          href="/dashboard/clima"
          className="group rounded-2xl border border-border bg-muted/30 p-4 transition hover:border-primary/40 hover:bg-muted/60"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Clima e pulverização
            </span>
            <CloudSun className="h-4 w-4 text-[var(--olho-amber-500)] transition group-hover:scale-110" />
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-foreground">
              {weatherHighlight.currentTempC ? `${weatherHighlight.currentTempC}°C` : '--'}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">
              ΔT: {weatherHighlight.deltaT ? `${weatherHighlight.deltaT}°C` : '--'}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                isSprayingFavorable ? 'bg-primary animate-pulse' : 'bg-[var(--olho-amber-500)]'
              }`}
            />
            <span className="truncate font-semibold text-foreground">
              {weatherHighlight.sprayingRecommendation || 'Acompanhe a previsão'}
            </span>
          </div>
        </Link>

        {/* Column 2: Financial Balance */}
        <Link
          href="/dashboard/financeiro"
          className="group rounded-2xl border border-border bg-muted/30 p-4 transition hover:border-primary/40 hover:bg-muted/60"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Balanço operacional
            </span>
            <TrendingUp className="h-4 w-4 text-primary transition group-hover:scale-110" />
          </div>

          <div className="mt-3 text-2xl font-semibold text-foreground">
            <span className={isCashflowPositive ? 'text-primary' : 'text-[var(--olho-clay-600)]'}>
              {formatarMoeda(financialHighlight.netResult)}
            </span>
          </div>

          <p className="mt-2 text-xs text-muted-foreground truncate">
            Receitas: {formatarMoeda(financialHighlight.totalRevenue)} • Despesas: {formatarMoeda(financialHighlight.totalExpenses)}
          </p>
        </Link>

        {/* Column 3: Herd & Compliance */}
        <Link
          href="/dashboard/rebanho"
          className="group rounded-2xl border border-border bg-muted/30 p-4 transition hover:border-primary/40 hover:bg-muted/60 sm:col-span-2 lg:col-span-1"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Rebanho e compliance
            </span>
            <Beef className="h-4 w-4 text-[var(--olho-sky-600)] transition group-hover:scale-110" />
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-foreground">
              {herdHighlight.totalActive}{' '}
              <span className="text-xs font-semibold text-muted-foreground">cab.</span>
            </span>
            <span className="text-xs font-semibold text-muted-foreground">
              ({herdHighlight.stockingRateUA} UA/ha)
            </span>
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground truncate">
            {complianceHighlight.expiredCount > 0 ? (
              <>
                <XCircle className="w-3.5 h-3.5 text-[var(--olho-clay-600)] shrink-0" />
                <span className="text-[var(--olho-clay-600)] font-medium">
                  {complianceHighlight.expiredCount} doc(s) vencido(s)
                </span>
              </>
            ) : complianceHighlight.expiring30dCount > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-[var(--olho-amber-500)] shrink-0" />
                <span className="text-[var(--olho-amber-500)] font-medium">
                  {complianceHighlight.expiring30dCount} doc(s) vencendo em 30d
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="text-muted-foreground font-medium">Todos os documentos em dia</span>
              </>
            )}
          </div>
        </Link>
      </div>

      {/* Strategic Recommendation Banner */}
      {keyPriorities.length > 0 && (
        <div className="relative z-10 mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Foco estratégico para hoje
              </span>
              <p className="text-xs font-medium text-foreground sm:text-sm">
                {keyPriorities[0]}
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/copilot"
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary transition hover:bg-primary/15"
          >
            <span>Consultar Copilot</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
