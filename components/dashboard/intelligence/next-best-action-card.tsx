'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Compass,
  ArrowRight,
  Clock,
  CheckCircle,
  Sparkles,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import type { NextBestAction } from '@/types/copilot.types';

interface NextBestActionCardProps {
  actions: NextBestAction[];
}

export function NextBestActionCard({ actions }: NextBestActionCardProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!actions || actions.length === 0) {
    return null;
  }

  const currentAction = actions[currentIndex] || actions[0];
  const hasMultiple = actions.length > 1;

  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-primary/30 bg-card p-6 text-foreground shadow-sm sm:p-7">
      {/* Eyebrow & Carousel Controls */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/30">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Próxima melhor ação
              </span>
              <span className="rounded-full bg-primary/10 px-2 py-0.2 text-[10px] font-bold text-primary border border-primary/30">
                Impacto {currentAction.impactLevel}
              </span>
            </div>
            <h3 className="mt-0.5 text-base font-semibold text-foreground sm:text-lg">
              {currentAction.title}
            </h3>
          </div>
        </div>

        {hasMultiple && (
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-semibold text-muted-foreground mr-1">
              {currentIndex + 1} de {actions.length}
            </span>
            <button
              onClick={() => setCurrentIndex((prev) => (prev > 0 ? prev - 1 : actions.length - 1))}
              aria-label="Ação anterior"
              className="min-h-9 min-w-9 rounded-lg border border-border bg-muted p-1 text-muted-foreground hover:bg-muted/70 transition"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setCurrentIndex((prev) => (prev < actions.length - 1 ? prev + 1 : 0))}
              aria-label="Próxima ação"
              className="min-h-9 min-w-9 rounded-lg border border-border bg-muted p-1 text-muted-foreground hover:bg-muted/70 transition"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 4-Part Rationale Grid (What / Why / Impact / Action) */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {/* O quê (What) */}
        <div className="rounded-2xl border border-border bg-muted/30 p-4">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            1. O que fazer
          </span>
          <p className="mt-1 text-xs font-medium text-foreground leading-relaxed">
            {currentAction.what}
          </p>
        </div>

        {/* Por quê (Why) */}
        <div className="rounded-2xl border border-border bg-muted/30 p-4">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            2. Por que agora
          </span>
          <p className="mt-1 text-xs font-medium text-foreground leading-relaxed">
            {currentAction.why}
          </p>
        </div>

        {/* Impacto (Impact) */}
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-primary">
            3. Impacto esperado
          </span>
          <p className="mt-1 text-xs font-medium text-foreground leading-relaxed">
            {currentAction.impact}
          </p>
        </div>
      </div>

      {/* Action CTA Bar */}
      <div className="mt-5 flex flex-col items-start justify-between gap-4 border-t border-border pt-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Tempo estimado: ~{currentAction.estimatedTimeMinutes} min</span>
          </div>
          <span>•</span>
          <span className="font-semibold text-primary">
            Score: {currentAction.priorityScore}/100
          </span>
        </div>

        <Link
          href={currentAction.actionUrl}
          className="flex min-h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
        >
          <span>{currentAction.actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
