'use client';

import React from 'react';
import Link from 'next/link';
import {
  Lock,
  Sparkles,
  ArrowRight,
  TrendingUp,
  CloudSun,
  Beef,
  FileCheck,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import type { OrganizationEntitlement } from '@/types/subscription.types';

interface CopilotPaywallProps {
  entitlement?: OrganizationEntitlement;
}

export function CopilotPaywall({ entitlement }: CopilotPaywallProps) {
  const isExpiredTrial = entitlement?.status === 'expired' || (entitlement?.isTrial === false && !entitlement?.hasPremiumAccess);

  return (
    <div className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-stone-800 bg-stone-950/95 p-8 text-stone-100 shadow-2xl backdrop-blur-2xl sm:p-12">
      {/* Background Subtle Gradient Glow */}
      <div
        className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-emerald-600/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10">
        {/* Header Badge */}
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
            <Lock className="h-6 w-6" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-bold text-emerald-400">
              <Sparkles className="h-3 w-3" />
              Recurso exclusivo do plano premium
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Copilot Agro • Inteligência artificial no campo
            </h1>
          </div>
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone-400 sm:text-base">
          Desbloqueie o poder da inteligência artificial agronômica conectada aos dados em tempo real da sua fazenda.
          Tome decisões mais seguras de pulverização, controle de fluxo de caixa, compliance e zootecnia com zero esforço manual.
        </p>

        {/* Feature Grid */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-3.5 rounded-2xl border border-stone-800/80 bg-stone-900/60 p-4 transition hover:border-emerald-500/30">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">
              <CloudSun className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Janela de pulverização e Delta T</h2>
              <p className="mt-0.5 text-xs text-stone-400">
                Diagnóstico agrometeorológico instantâneo com base no algoritmo Delta T da Embrapa.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-stone-800/80 bg-stone-900/60 p-4 transition hover:border-emerald-500/30">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Análise de caixa e centros de custo</h2>
              <p className="mt-0.5 text-xs text-stone-400">
                Auditoria contínua de despesas, custo por arroba (@) e projeção de margem operacional.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-stone-800/80 bg-stone-900/60 p-4 transition hover:border-emerald-500/30">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">
              <Beef className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Monitoramento de rebanho e lotação</h2>
              <p className="mt-0.5 text-xs text-stone-400">
                Taxa de lotação em UA/ha em tempo real e recomendações de rodízio de pastagem.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-stone-800/80 bg-stone-900/60 p-4 transition hover:border-emerald-500/30">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">
              <FileCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Alertas preditivos de compliance</h2>
              <p className="mt-0.5 text-xs text-stone-400">
                Avisos automáticos de vencimento de CAR, ITR, CCIR e licenças ambientais.
              </p>
            </div>
          </div>
        </div>

        {/* Pricing & CTA Card */}
        <div className="mt-8 flex flex-col items-start justify-between gap-6 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/40 via-stone-900/60 to-emerald-950/20 p-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black text-white sm:text-3xl">R$ 97,00</span>
              <span className="text-xs text-stone-400">/ mês</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>14 dias de teste gratuito • Cancele quando quiser</span>
            </div>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <Link
              href="/dashboard/assinatura"
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-stone-950 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition hover:bg-emerald-400"
            >
              <span>{isExpiredTrial ? 'Renovar plano premium' : 'Ativar 14 dias grátis'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="flex items-center justify-center rounded-xl border border-stone-800 bg-stone-900/80 px-4 py-3.5 text-xs font-semibold text-stone-300 transition hover:bg-stone-800"
            >
              Voltar ao painel
            </Link>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-stone-500">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>Pagamento 100% seguro processado via Mercado Pago</span>
        </div>
      </div>
    </div>
  );
}
