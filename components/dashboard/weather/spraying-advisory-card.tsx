'use client';

import React from 'react';
import type { SprayingAdvisory } from '@/types/weather.types';
import { CheckCircle2, AlertTriangle, XCircle, Gauge, Info } from 'lucide-react';

interface SprayingAdvisoryCardProps {
  spraying: SprayingAdvisory;
}

export function SprayingAdvisoryCard({ spraying }: SprayingAdvisoryCardProps) {
  const { canSprayNow, riskLevel, primaryReason, recommendation, deltaT, deltaTStatus, windStatus, tempStatus } = spraying;

  const getRiskConfig = () => {
    switch (riskLevel) {
      case 'ideal':
        return {
          title: 'Janela de pulverização aberta (Condições ideais)',
          bg: 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300',
          badgeBg: 'bg-emerald-500 text-white',
          icon: CheckCircle2,
          iconColor: 'text-emerald-400',
        };
      case 'moderado':
        return {
          title: 'Janela com restrições (Atenção redobrada)',
          bg: 'border-amber-500/30 bg-amber-950/20 text-amber-300',
          badgeBg: 'bg-amber-500 text-white',
          icon: AlertTriangle,
          iconColor: 'text-amber-400',
        };
      case 'alto':
        return {
          title: 'Risco elevado de deriva ou evaporação',
          bg: 'border-orange-500/30 bg-orange-950/20 text-orange-300',
          badgeBg: 'bg-orange-600 text-white',
          icon: AlertTriangle,
          iconColor: 'text-orange-400',
        };
      case 'critico':
      default:
        return {
          title: 'Pulverização não recomendada (Risco crítico)',
          bg: 'border-red-500/30 bg-red-950/20 text-red-300',
          badgeBg: 'bg-red-600 text-white',
          icon: XCircle,
          iconColor: 'text-red-400',
        };
    }
  };

  const config = getRiskConfig();
  const IconComponent = config.icon;

  return (
    <div className={`rounded-2xl border p-6 shadow-sm ${config.bg}`}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <IconComponent className={`h-6 w-6 shrink-0 mt-0.5 ${config.iconColor}`} />
          <div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${config.badgeBg}`}>
                {riskLevel}
              </span>
              <h3 className="text-base font-bold text-stone-900 dark:text-white">
                {config.title}
              </h3>
            </div>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-300">
              {primaryReason}
            </p>
          </div>
        </div>

        {/* Delta T Gauge Display */}
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 backdrop-blur-xs">
          <Gauge className="h-5 w-5 text-emerald-400" />
          <div>
            <div className="text-xs font-bold text-stone-900 dark:text-white">
              Delta T: <span className="text-sm font-extrabold text-emerald-400">{deltaT}°C</span>
            </div>
            <span className="text-[10px] text-stone-500 dark:text-stone-400">
              Faixa ideal Embrapa: 2.0°C - 6.0°C
            </span>
          </div>
        </div>
      </div>

      {/* Advisory Breakdown */}
      <div className="mt-5 grid grid-cols-1 gap-3 border-t border-stone-200/50 pt-4 dark:border-stone-800 sm:grid-cols-3">
        <div className="rounded-xl bg-white/40 p-3 dark:bg-stone-900/40">
          <span className="text-[10px] font-bold uppercase text-stone-500">Parâmetro Delta T</span>
          <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-stone-800 dark:text-stone-200">
            {deltaTStatus === 'ideal' ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>Ideal para absorção</span>
              </>
            ) : deltaTStatus === 'low_risk_evaporation' ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>Gota muito persistente</span>
              </>
            ) : (
              <>
                <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                <span>Alta perda por evaporação</span>
              </>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-white/40 p-3 dark:bg-stone-900/40">
          <span className="text-[10px] font-bold uppercase text-stone-500">Comportamento do vento</span>
          <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-stone-800 dark:text-stone-200">
            {windStatus === 'ideal' ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>Ventos favoráveis (3-10 km/h)</span>
              </>
            ) : windStatus === 'calm' ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>Calmaria (risco de inversão)</span>
              </>
            ) : (
              <>
                <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                <span>Ventos fortes (risco de deriva)</span>
              </>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-white/40 p-3 dark:bg-stone-900/40">
          <span className="text-[10px] font-bold uppercase text-stone-500">Recomendação técnica</span>
          <p className="mt-0.5 text-xs font-semibold text-stone-800 dark:text-stone-200 truncate" title={recommendation}>
            {recommendation}
          </p>
        </div>
      </div>
    </div>
  );
}
