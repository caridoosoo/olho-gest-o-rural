'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  FileWarning,
  DollarSign,
  CloudRain,
  Beef,
  ArrowRight,
  CheckCircle2,
  X,
} from 'lucide-react';
import type { AttentionItem } from '@/types/copilot.types';

interface AttentionCenterCardProps {
  items: AttentionItem[];
  onDismiss?: (id: string) => void;
}

export function AttentionCenterCard({ items, onDismiss }: AttentionCenterCardProps) {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const activeAlerts = items.filter((it) => !dismissedIds.has(it.id));

  const handleDismiss = (id: string) => {
    setDismissedIds((prev) => new Set([...prev, id]));
    onDismiss?.(id);
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'documentos':
      case 'compliance':
        return <FileWarning className="h-4 w-4" />;
      case 'financeiro':
      case 'caixa':
        return <DollarSign className="h-4 w-4" />;
      case 'clima':
      case 'meteorologia':
        return <CloudRain className="h-4 w-4" />;
      case 'rebanho':
      case 'zootecnia':
        return <Beef className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  return (
    <div className="rounded-3xl border border-border bg-card p-5 text-foreground shadow-sm sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)] border border-[var(--olho-amber-500)]/20">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground sm:text-base">
              Centro de atenção operacional
            </h3>
            <p className="text-xs text-muted-foreground">
              Riscos regulatórios, fiscais, zootécnicos e meteorológicos ativos
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
            activeAlerts.length > 0
              ? 'bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)] border border-[var(--olho-amber-500)]/20'
              : 'bg-primary/10 text-primary border border-primary/20'
          }`}
        >
          {activeAlerts.length} {activeAlerts.length === 1 ? 'pendência' : 'pendências'}
        </span>
      </div>

      {/* Alerts Feed */}
      <div className="mt-4 space-y-3">
        {activeAlerts.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-xs text-primary">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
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
                    ? 'border-[var(--olho-clay-600)]/30 bg-clay-100/40'
                    : isWarning
                    ? 'border-[var(--olho-amber-500)]/30 bg-amber-100/40'
                    : 'border-border bg-muted/30'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                        isCritical
                          ? 'border-[var(--olho-clay-600)]/30 bg-[var(--olho-clay-600)]/10 text-[var(--olho-clay-600)]'
                          : isWarning
                          ? 'border-[var(--olho-amber-500)]/30 bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)]'
                          : 'border-border bg-muted text-muted-foreground'
                      }`}
                    >
                      {getCategoryIcon(alert.category)}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-1.5 py-0.2 text-[10px] font-bold uppercase ${
                            isCritical
                              ? 'bg-[var(--olho-clay-600)]/15 text-[var(--olho-clay-600)]'
                              : isWarning
                              ? 'bg-[var(--olho-amber-500)]/15 text-[var(--olho-amber-500)]'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {isCritical ? 'Crítico' : isWarning ? 'Atenção' : 'Informativo'}
                        </span>
                        <h4 className="text-xs font-semibold text-foreground">
                          {alert.title}
                        </h4>
                      </div>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {alert.description}
                      </p>

                      <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                        <strong>Impacto</strong>: {alert.impact}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDismiss(alert.id)}
                    aria-label="Dispensar alerta"
                    className="min-h-9 min-w-9 shrink-0 rounded-lg p-1 text-muted-foreground hover:bg-muted transition"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-end border-t border-border pt-2.5">
                  <Link
                    href={alert.actionUrl}
                    className={`flex items-center gap-1 text-xs font-bold transition hover:underline ${
                      isCritical
                        ? 'text-[var(--olho-clay-600)]'
                        : isWarning
                        ? 'text-[var(--olho-amber-500)]'
                        : 'text-primary'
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
