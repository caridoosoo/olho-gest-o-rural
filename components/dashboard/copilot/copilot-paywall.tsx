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
    <div className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-border bg-card p-8 text-foreground shadow-sm sm:p-12">
      {/* Background Subtle Gradient Glow */}
      <div
        className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-primary/5 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-[var(--olho-amber-500)]/5 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10">
        {/* Header Badge */}
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--olho-amber-500)]/30 bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)]">
            <Lock className="h-6 w-6" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-0.5 text-xs font-bold text-primary">
              <Sparkles className="h-3 w-3" />
              Recurso exclusivo do plano premium
            </span>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Copilot Agro • Inteligência artificial no campo
            </h1>
          </div>
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Desbloqueie o poder da inteligência artificial agronômica conectada aos dados em tempo real da sua fazenda.
          Tome decisões mais seguras de pulverização, controle de fluxo de caixa, compliance e zootecnia com zero esforço manual.
        </p>

        {/* Feature Grid */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-muted/30 p-4 transition hover:border-primary/30">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <CloudSun className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Janela de pulverização e Delta T</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Diagnóstico agrometeorológico instantâneo com base no algoritmo Delta T da Embrapa.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-muted/30 p-4 transition hover:border-primary/30">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Análise de caixa e centros de custo</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Auditoria contínua de despesas, custo por arroba (@) e projeção de margem operacional.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-muted/30 p-4 transition hover:border-primary/30">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Beef className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Monitoramento de rebanho e lotação</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Taxa de lotação em UA/ha em tempo real e recomendações de rodízio de pastagem.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-muted/30 p-4 transition hover:border-primary/30">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <FileCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Alertas preditivos de compliance</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Avisos automáticos de vencimento de CAR, ITR, CCIR e licenças ambientais.
              </p>
            </div>
          </div>
        </div>

        {/* Pricing & CTA Card */}
        <div className="mt-8 flex flex-col items-start justify-between gap-6 rounded-2xl border border-primary/30 bg-primary/5 p-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-semibold text-foreground sm:text-3xl">R$ 97,00</span>
              <span className="text-xs text-muted-foreground">/ mês</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-primary">
              <CheckCircle2 className="h-4 w-4" />
              <span>14 dias de teste gratuito • Cancele quando quiser</span>
            </div>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <Link
              href="/dashboard/assinatura"
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              <span>{isExpiredTrial ? 'Renovar plano premium' : 'Ativar 14 dias grátis'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="flex min-h-11 items-center justify-center rounded-xl border border-border bg-muted px-4 py-3.5 text-xs font-semibold text-muted-foreground transition hover:bg-muted/70"
            >
              Voltar ao painel
            </Link>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <span>Pagamento 100% seguro processado via Mercado Pago</span>
        </div>
      </div>
    </div>
  );
}
