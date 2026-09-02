'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, Clock, AlertTriangle, ArrowRight } from 'lucide-react';
import type { OrganizationEntitlement } from '@/types/subscription.types';

interface TrialBannerProps {
  entitlement: OrganizationEntitlement;
  className?: string;
}

export function TrialBanner({ entitlement, className = '' }: TrialBannerProps) {
  // If user is already an active paying premium subscriber, no trial banner needed
  if (entitlement.plan === 'premium' && entitlement.status === 'active') {
    return null;
  }

  // Active 14-day trial state
  if (entitlement.isTrial && entitlement.trialDaysLeft > 0) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border border-[var(--olho-amber-500)]/30 bg-[var(--olho-amber-500)]/10 p-4 sm:p-5 ${className}`}
        role="region"
        aria-label="Status do período de teste"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--olho-amber-500)]/20 text-[var(--olho-amber-500)]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[var(--olho-ink-900)]">
                  Período de teste Premium ativo
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--olho-amber-500)]/20 px-2.5 py-0.5 text-xs font-medium text-[var(--olho-amber-500)]">
                  <Clock className="h-3 w-3" />
                  {entitlement.trialDaysLeft}{' '}
                  {entitlement.trialDaysLeft === 1 ? 'dia restante' : 'dias restantes'}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--olho-ink-600)] sm:text-sm">
                Aproveite acesso ilimitado ao Copilot Agro com IA, relatórios avançados e gestão
                multi-fazenda sem compromisso.
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/assinatura"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--olho-pine-700)] px-4 py-2.5 text-xs font-semibold text-white shadow-[var(--shadow-xs)] transition hover:bg-[var(--olho-pine-600)] focus:outline-none focus:ring-2 focus:ring-[var(--olho-pine-700)]/30 focus:ring-offset-2 sm:text-sm"
          >
            Garantir plano Premium
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  // Expired trial state
  if (!entitlement.hasPremiumAccess) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border border-[var(--olho-clay-600)]/30 bg-[var(--olho-clay-600)]/5 p-4 sm:p-5 ${className}`}
        role="alert"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--olho-clay-600)]/10 text-[var(--olho-clay-600)]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <span className="font-semibold text-[var(--olho-clay-600)]">
                Seu período de teste gratuito encerrou
              </span>
              <p className="mt-1 text-xs text-[var(--olho-ink-600)] sm:text-sm">
                Faça o upgrade para o Plano Premium por R$ 97/mês para desbloquear o Copilot Agro e
                relatórios avançados.
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/assinatura"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--olho-pine-700)] px-4 py-2.5 text-xs font-semibold text-white shadow-[var(--shadow-xs)] transition hover:bg-[var(--olho-pine-600)] focus:outline-none focus:ring-2 focus:ring-[var(--olho-pine-700)]/30 focus:ring-offset-2 sm:text-sm"
          >
            Assinar por R$ 97/mês
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return null;
}
