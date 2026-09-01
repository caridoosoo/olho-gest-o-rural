'use client';

import React from 'react';
import Link from 'next/link';
import {
  Sun,
  CloudSun,
  TrendingUp,
  Beef,
  FileCheck,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { formatarMoeda } from '@/lib/utils/formatters';
import type { MorningBrief } from '@/types/copilot.types';

interface MorningBriefCardProps {
  brief: MorningBrief;
}

export function MorningBriefCard({ brief }: MorningBriefCardProps) {
  const {
    greeting,
    dateFormatted,
    farmName,
    healthScore,
    healthStatus,
    headline,
    weatherHighlight,
    financialHighlight,
    herdHighlight,
    complianceHighlight,
    keyPriorities,
  } = brief;

  const isSprayingFavorable = weatherHighlight.sprayingStatus === 'favoravel';
  const isCashflowPositive = financialHighlight.netResult >= 0;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-emerald-900/40 bg-gradient-to-br from-[#0c1a14] via-[#091510] to-[#060e0a] p-6 text-white shadow-2xl backdrop-blur-xl sm:p-8">
      {/* Background Decorative Mesh & Glow */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-teal-600/10 blur-3xl" />

      {/* Header Section */}
      <div className="relative z-10 flex flex-col justify-between gap-4 border-b border-stone-800/80 pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Morning Brief • Inteligência Operacional
            </span>
          </div>
          <h2 className="mt-2 text-xl font-black tracking-tight sm:text-2xl">
            {greeting}, {farmName || 'Produtor'}.
          </h2>
          <p className="mt-0.5 text-xs font-medium text-stone-400">
            {dateFormatted} • {headline}
          </p>
        </div>

        {/* Farm Health Score Gauge */}
        <div className="flex items-center gap-3 self-start rounded-2xl border border-stone-800/80 bg-stone-900/60 p-3 backdrop-blur-md sm:self-auto">
          <div className="text-right">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Saúde da Fazenda
            </span>
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                healthStatus === 'excelente' || healthStatus === 'bom'
                  ? 'text-emerald-400'
                  : healthStatus === 'atencao'
                  ? 'text-amber-400'
                  : 'text-red-400'
              }`}
            >
              {healthStatus}
            </span>
          </div>

          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl border text-base font-black shadow-inner ${
              healthStatus === 'excelente' || healthStatus === 'bom'
                ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                : healthStatus === 'atencao'
                ? 'border-amber-500/40 bg-amber-950/60 text-amber-300'
                : 'border-red-500/40 bg-red-950/60 text-red-300'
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
          className="group rounded-2xl border border-stone-800/80 bg-stone-900/50 p-4 transition hover:border-emerald-500/40 hover:bg-stone-900/80"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Clima e pulverização
            </span>
            <CloudSun className="h-4 w-4 text-amber-400 transition group-hover:scale-110" />
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">
              {weatherHighlight.currentTempC ? `${weatherHighlight.currentTempC}°C` : '--'}
            </span>
            <span className="text-xs font-semibold text-stone-400">
              ΔT: {weatherHighlight.deltaT ? `${weatherHighlight.deltaT}°C` : '--'}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                isSprayingFavorable ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span className="truncate font-semibold text-stone-200">
              {weatherHighlight.sprayingRecommendation || 'Acompanhe a previsão'}
            </span>
          </div>
        </Link>

        {/* Column 2: Financial Balance */}
        <Link
          href="/dashboard/financeiro"
          className="group rounded-2xl border border-stone-800/80 bg-stone-900/50 p-4 transition hover:border-emerald-500/40 hover:bg-stone-900/80"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Balanço operacional
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-400 transition group-hover:scale-110" />
          </div>

          <div className="mt-3 text-2xl font-black text-white">
            <span className={isCashflowPositive ? 'text-emerald-400' : 'text-red-400'}>
              {formatarMoeda(financialHighlight.netResult)}
            </span>
          </div>

          <p className="mt-2 text-xs text-stone-400 truncate">
            Receitas: {formatarMoeda(financialHighlight.totalRevenue)} • Despesas: {formatarMoeda(financialHighlight.totalExpenses)}
          </p>
        </Link>

        {/* Column 3: Herd & Compliance */}
        <Link
          href="/dashboard/rebanho"
          className="group rounded-2xl border border-stone-800/80 bg-stone-900/50 p-4 transition hover:border-emerald-500/40 hover:bg-stone-900/80 sm:col-span-2 lg:col-span-1"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Rebanho e compliance
            </span>
            <Beef className="h-4 w-4 text-blue-400 transition group-hover:scale-110" />
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">
              {herdHighlight.totalActive}{' '}
              <span className="text-xs font-semibold text-stone-400">cab.</span>
            </span>
            <span className="text-xs font-semibold text-stone-400">
              ({herdHighlight.stockingRateUA} UA/ha)
            </span>
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-stone-300 truncate">
            {complianceHighlight.expiredCount > 0 ? (
              <>
                <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span className="text-rose-300 font-medium">
                  {complianceHighlight.expiredCount} doc(s) vencido(s)
                </span>
              </>
            ) : complianceHighlight.expiring30dCount > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="text-amber-300 font-medium">
                  {complianceHighlight.expiring30dCount} doc(s) vencendo em 30d
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-stone-400 font-medium">Todos os documentos em dia</span>
              </>
            )}
          </div>
        </Link>
      </div>

      {/* Strategic Recommendation Banner */}
      {keyPriorities.length > 0 && (
        <div className="relative z-10 mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Foco estratégico para hoje
              </span>
              <p className="text-xs font-medium text-stone-200 sm:text-sm">
                {keyPriorities[0]}
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/copilot"
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/30"
          >
            <span>Consultar Copilot</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
