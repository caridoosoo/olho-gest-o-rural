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
    <div className="relative overflow-hidden rounded-3xl border-2 border-emerald-600/40 bg-gradient-to-br from-emerald-950/30 via-stone-900/60 to-emerald-950/15 p-6 text-stone-100 shadow-md backdrop-blur-xl sm:p-7">
      {/* Eyebrow & Carousel Controls */}
      <div className="flex items-center justify-between border-b border-emerald-900/40 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Próxima melhor ação
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.2 text-[10px] font-bold text-emerald-300 border border-emerald-500/30">
                Impacto {currentAction.impactLevel}
              </span>
            </div>
            <h3 className="mt-0.5 text-base font-extrabold text-white sm:text-lg">
              {currentAction.title}
            </h3>
          </div>
        </div>

        {hasMultiple && (
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-semibold text-stone-400 mr-1">
              {currentIndex + 1} de {actions.length}
            </span>
            <button
              onClick={() => setCurrentIndex((prev) => (prev > 0 ? prev - 1 : actions.length - 1))}
              aria-label="Ação anterior"
              className="rounded-lg border border-stone-800 bg-stone-900/80 p-1 text-stone-300 hover:bg-stone-800 transition"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setCurrentIndex((prev) => (prev < actions.length - 1 ? prev + 1 : 0))}
              aria-label="Próxima ação"
              className="rounded-lg border border-stone-800 bg-stone-900/80 p-1 text-stone-300 hover:bg-stone-800 transition"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 4-Part Rationale Grid (What / Why / Impact / Action) */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {/* O quê (What) */}
        <div className="rounded-2xl border border-stone-800/80 bg-stone-900/70 p-4">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">
            1. O que fazer
          </span>
          <p className="mt-1 text-xs font-medium text-stone-200 leading-relaxed">
            {currentAction.what}
          </p>
        </div>

        {/* Por quê (Why) */}
        <div className="rounded-2xl border border-stone-800/80 bg-stone-900/70 p-4">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">
            2. Por que agora
          </span>
          <p className="mt-1 text-xs font-medium text-stone-200 leading-relaxed">
            {currentAction.why}
          </p>
        </div>

        {/* Impacto (Impact) */}
        <div className="rounded-2xl border border-stone-800/80 bg-stone-900/70 p-4">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            3. Impacto esperado
          </span>
          <p className="mt-1 text-xs font-medium text-stone-200 leading-relaxed">
            {currentAction.impact}
          </p>
        </div>
      </div>

      {/* Action CTA Bar */}
      <div className="mt-5 flex flex-col items-start justify-between gap-4 border-t border-emerald-900/40 pt-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3 text-xs text-stone-400">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-stone-400" />
            <span>Tempo estimado: ~{currentAction.estimatedTimeMinutes} min</span>
          </div>
          <span>•</span>
          <span className="font-semibold text-emerald-400">
            Score: {currentAction.priorityScore}/100
          </span>
        </div>

        <Link
          href={currentAction.actionUrl}
          className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-stone-950 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition hover:bg-emerald-400"
        >
          <span>{currentAction.actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
