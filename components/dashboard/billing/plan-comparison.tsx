'use client';

import React, { useState } from 'react';
import { Check, X, Sparkles, Loader2, ExternalLink } from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '@/lib/constants/plans';
import type { OrganizationEntitlement } from '@/types/subscription.types';

interface PlanComparisonProps {
  entitlement: OrganizationEntitlement;
  organizationId: string;
}

export function PlanComparison({ entitlement, organizationId }: PlanComparisonProps) {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isPremiumActive = entitlement.plan === 'premium' && entitlement.status === 'active';

  const handleCheckout = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);

      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId,
          returnUrl: `${window.location.origin}/dashboard/assinatura?billing=success`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Falha ao iniciar processo de assinatura.');
      }

      if (data.initPoint) {
        window.location.href = data.initPoint;
      } else {
        throw new Error('Link de checkout não retornado pelo gateway.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar assinatura.';
      setErrorMessage(msg);
      setLoading(false);
    }
  };

  const freePlan = SUBSCRIPTION_PLANS.free;
  const premiumPlan = SUBSCRIPTION_PLANS.premium;

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="font-display text-xl font-semibold text-foreground sm:text-2xl">
          Compare os planos do OLHO Gestão Rural
        </h3>
        <p className="mx-auto mt-2 max-w-2xl text-xs text-muted-foreground sm:text-sm">
          Escolha a solução ideal para a escala e complexidade da sua operação agropecuária.
        </p>
      </div>

      {errorMessage && (
        <div className="mx-auto max-w-xl rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-center text-xs text-destructive sm:text-sm">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Free Plan Card */}
        <div className="relative flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-lg font-semibold text-foreground">{freePlan.name}</h4>
                <p className="mt-1 text-xs text-muted-foreground">{freePlan.description}</p>
              </div>
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                Essencial
              </span>
            </div>

            <div className="mt-6 border-b border-border pb-6">
              <div className="text-3xl font-semibold text-foreground">
                R$ 0
                <span className="text-sm font-normal text-muted-foreground"> / mês</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Sem custos ou compromissos</p>
            </div>

            <ul className="mt-6 space-y-3.5">
              {freePlan.features.map((feature, idx) => (
                <li key={idx} className="flex items-start gap-3 text-xs sm:text-sm">
                  {feature.included ? (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-olho-sage-200 text-olho-pine-700">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                  ) : (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-olho-mist text-olho-ink-600">
                      <X className="h-3.5 w-3.5" />
                    </div>
                  )}
                  <span
                    className={
                      feature.included ? 'text-foreground' : 'text-muted-foreground line-through'
                    }
                  >
                    {feature.name}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 pt-6">
            <button
              type="button"
              disabled
              className="min-h-11 w-full rounded-xl border border-border bg-muted px-4 py-3 text-xs font-semibold text-muted-foreground sm:text-sm"
            >
              {!isPremiumActive && !entitlement.isTrial ? 'Plano atual' : 'Plano gratuito'}
            </button>
          </div>
        </div>

        {/* Premium Plan Card */}
        <div className="relative flex flex-col justify-between rounded-2xl border-2 border-primary/40 bg-card p-6 shadow-md sm:p-8">
          <div className="absolute -top-3 right-6 inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1 text-xs font-bold text-primary-foreground shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Recomendado
          </div>

          <div>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-lg font-semibold text-primary">{premiumPlan.name}</h4>
                <p className="mt-1 text-xs text-muted-foreground">{premiumPlan.description}</p>
              </div>
            </div>

            <div className="mt-6 border-b border-border pb-6">
              <div className="text-3xl font-semibold text-foreground">
                R$ 97,00
                <span className="text-sm font-normal text-muted-foreground"> / mês</span>
              </div>
              <p className="mt-1 text-xs text-olho-amber-500">
                14 dias de teste sem cartão • Cancele quando quiser
              </p>
            </div>

            <ul className="mt-6 space-y-3.5">
              {premiumPlan.features.map((feature, idx) => (
                <li key={idx} className="flex items-start gap-3 text-xs sm:text-sm">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-olho-pine-700/10 text-olho-pine-700">
                    <Check className="h-3.5 w-3.5" />
                  </div>
                  <span className="font-medium text-foreground">{feature.name}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 pt-6">
            {isPremiumActive ? (
              <div className="w-full rounded-xl bg-primary/10 py-3 text-center text-xs font-semibold text-primary ring-1 ring-inset ring-primary/20 sm:text-sm">
                Seu plano atual ativo
              </div>
            ) : (
              <button
                type="button"
                onClick={handleCheckout}
                disabled={loading}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-60 sm:text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Iniciando Mercado Pago...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Assinar produtor premium (R$ 97/mês)
                    <ExternalLink className="h-4 w-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
