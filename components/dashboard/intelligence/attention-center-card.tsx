'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  ArrowRight,
  X,
  FileCheck,
  TrendingUp,
  Beef,
  CloudSun,
} from 'lucide-react';
import type { AttentionItem } from '@/types/copilot.types';

interface AttentionCenterCardProps {
  alerts: AttentionItem[];
}

export function AttentionCenterCard({ alerts }: AttentionCenterCardProps) {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const activeAlerts = alerts.filter((a) => !dismissedIds.has(a.id));

  const handleDismiss = (id: string) => {
    setDismissedIds((prev) => new Set(prev).add(id));
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'compliance':
        return <FileCheck className="h-4 w-4" />;
      case 'financial':
        return <TrendingUp className="h-4 w-4" />;
      case 'herd':
        return <Beef className="h-4 w-4" />;
      case 'weather':
        return <CloudSun className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  return (
    <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50 sm:p-7">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-stone-200/80 pb-4 dark:border-stone-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-stone-900 dark:text-white sm:text-base">
              Centro de atenção operacional
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Riscos regulatórios, fiscais, zootécnicos e meteorológicos ativos
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
            activeAlerts.length > 0
              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
          }`}
        >
          {activeAlerts.length} {activeAlerts.length === 1 ? 'pendência' : 'pendências'}
        </span>
      </div>

      {/* Alerts Feed */}
      <div className="mt-4 space-y-3">
        {activeAlerts.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-50/50 p-4 text-xs text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <strong className="block font-bold">Tudo sob controle</strong>
              <span>Nenhum alerta crítico ou vencimento iminente detectado para a propriedade.</span>
            </div>
          </div>
        ) : (
          activeAlerts.slice(0, 4).map((alert) => {
            const isCritical = alert.severity === 'critical' || alert.severity === 'critico';
            const isWarning = alert.severity === 'warning' || alert.severity === 'aviso';

            return (
              <div
                key={alert.id}
                className={`relative rounded-2xl border p-4 transition ${
                  isCritical
                    ? 'border-red-500/30 bg-red-50/40 dark:border-red-900/40 dark:bg-red-950/20'
                    : isWarning
                    ? 'border-amber-500/30 bg-amber-50/40 dark:border-amber-900/40 dark:bg-amber-950/20'
                    : 'border-stone-200 bg-stone-50/60 dark:border-stone-800 dark:bg-stone-900/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                        isCritical
                          ? 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'
                          : isWarning
                          ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          : 'border-stone-400/30 bg-stone-500/10 text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      {getCategoryIcon(alert.category)}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-1.5 py-0.2 text-[10px] font-bold uppercase ${
                            isCritical
                              ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                              : isWarning
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300'
                          }`}
                        >
                          {isCritical ? 'Crítico' : isWarning ? 'Atenção' : 'Informativo'}
                        </span>
                        <h4 className="text-xs font-bold text-stone-900 dark:text-white">
                          {alert.title}
                        </h4>
                      </div>

                      <p className="mt-1 text-xs text-stone-600 dark:text-stone-300">
                        {alert.description}
                      </p>

                      <p className="mt-1 text-[11px] font-medium text-stone-500 dark:text-stone-400">
                        <strong>Impacto</strong>: {alert.impact}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDismiss(alert.id)}
                    aria-label="Dispensar alerta"
                    className="shrink-0 rounded-lg p-1 text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-800 transition"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-end border-t border-stone-200/60 pt-2.5 dark:border-stone-800/60">
                  <Link
                    href={alert.actionUrl}
                    className={`flex items-center gap-1 text-xs font-bold transition hover:underline ${
                      isCritical
                        ? 'text-red-600 dark:text-red-400'
                        : isWarning
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    <span>{alert.actionLabel}</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
