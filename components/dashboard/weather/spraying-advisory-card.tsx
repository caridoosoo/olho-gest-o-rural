'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle, Gauge, Wind, Droplets } from 'lucide-react';
import type { SprayingAdvisory } from '@/types/weather.types';

interface SprayingAdvisoryCardProps {
  advisory: SprayingAdvisory;
}

export function SprayingAdvisoryCard({ advisory }: SprayingAdvisoryCardProps) {
  const { riskLevel, deltaT, deltaTStatus, windStatus, primaryReason, recommendation } = advisory;

  const getRiskConfig = () => {
    switch (riskLevel) {
      case 'ideal':
        return {
          title: 'Janela de pulverização aberta (Condições ideais)',
          bg: 'border-primary/30 bg-primary/5 text-primary',
          badgeBg: 'bg-primary text-primary-foreground',
          icon: CheckCircle2,
          iconColor: 'text-primary',
        };
      case 'moderado':
        return {
          title: 'Janela com restrições (Atenção redobrada)',
          bg: 'border-[var(--olho-amber-500)]/30 bg-amber-100 text-amber-900',
          badgeBg: 'bg-[var(--olho-amber-500)] text-white',
          icon: AlertTriangle,
          iconColor: 'text-[var(--olho-amber-500)]',
        };
      case 'alto':
        return {
          title: 'Risco elevado de deriva ou evaporação',
          bg: 'border-[var(--olho-clay-600)]/30 bg-clay-100 text-clay-900',
          badgeBg: 'bg-[var(--olho-clay-600)] text-white',
          icon: AlertTriangle,
          iconColor: 'text-[var(--olho-clay-600)]',
        };
      case 'critico':
      default:
        return {
          title: 'Pulverização não recomendada (Risco crítico)',
          bg: 'border-[var(--olho-clay-600)]/30 bg-clay-100 text-clay-900',
          badgeBg: 'bg-[var(--olho-clay-600)] text-white',
          icon: XCircle,
          iconColor: 'text-[var(--olho-clay-600)]',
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
              <h3 className="text-base font-semibold text-foreground">
                {config.title}
              </h3>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {primaryReason}
            </p>
          </div>
        </div>

        {/* Delta T Gauge Display */}
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card/70 px-4 py-2.5">
          <Gauge className="h-5 w-5 text-primary" />
          <div>
            <div className="text-xs font-bold text-foreground">
              Delta T: <span className="text-sm font-extrabold text-primary">{deltaT}°C</span>
            </div>
            <span className="text-[10px] text-muted-foreground">
              Faixa ideal Embrapa: 2.0°C - 6.0°C
            </span>
          </div>
        </div>
      </div>

      {/* Advisory Breakdown */}
      <div className="mt-5 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
        <div className="rounded-xl bg-card/60 p-3">
          <span className="text-[10px] font-bold uppercase text-muted-foreground">Parâmetro Delta T</span>
          <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-foreground">
            {deltaTStatus === 'ideal' ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Ideal para absorção</span>
              </>
            ) : deltaTStatus === 'low_risk_evaporation' ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--olho-amber-500)] shrink-0" />
                <span>Gota muito persistente</span>
              </>
            ) : (
              <>
                <XCircle className="h-3.5 w-3.5 text-[var(--olho-clay-600)] shrink-0" />
                <span>Alta perda por evaporação</span>
              </>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-card/60 p-3">
          <span className="text-[10px] font-bold uppercase text-muted-foreground">Comportamento do vento</span>
          <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-foreground">
            {windStatus === 'ideal' ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Ventos favoráveis (3-10 km/h)</span>
              </>
            ) : windStatus === 'calm' ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--olho-amber-500)] shrink-0" />
                <span>Calmaria (risco de inversão)</span>
              </>
            ) : (
              <>
                <XCircle className="h-3.5 w-3.5 text-[var(--olho-clay-600)] shrink-0" />
                <span>Ventos fortes (risco de deriva)</span>
              </>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-card/60 p-3">
          <span className="text-[10px] font-bold uppercase text-muted-foreground">Recomendação técnica</span>
          <p className="mt-0.5 text-xs font-semibold text-foreground truncate" title={recommendation}>
            {recommendation}
          </p>
        </div>
      </div>
    </div>
  );
}
