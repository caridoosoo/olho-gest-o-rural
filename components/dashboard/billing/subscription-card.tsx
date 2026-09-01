'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  ShieldCheck,
  Calendar,
  AlertCircle,
  Loader2,
  ExternalLink,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import type { Subscription, OrganizationEntitlement } from '@/types/subscription.types';
import { formatarDataExtenso } from '@/lib/utils/formatters';

interface SubscriptionCardProps {
  subscription: Subscription | null;
  entitlement: OrganizationEntitlement;
  organizationId: string;
  organizationName?: string;
}

export function SubscriptionCard({
  subscription,
  entitlement,
  organizationId,
  organizationName = 'Sua Organização',
}: SubscriptionCardProps) {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isPremiumActive = entitlement.plan === 'premium' && entitlement.status === 'active';
  const isTrial = entitlement.isTrial;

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
        // Redirect to Mercado Pago secure checkout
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

  const getStatusBadge = () => {
    if (isPremiumActive) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-inset ring-emerald-500/20">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Ativa
        </span>
      );
    }
    if (isTrial) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-dourado-500/10 px-3 py-1 text-xs font-semibold text-dourado-400 ring-1 ring-inset ring-dourado-500/20">
          <Clock className="h-3.5 w-3.5" />
          Período de teste (14 dias)
        </span>
      );
    }
    if (entitlement.status === 'past_due') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400 ring-1 ring-inset ring-amber-500/20">
          <AlertCircle className="h-3.5 w-3.5" />
          Pagamento pendente
        </span>
      );
    }
    if (entitlement.status === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-500/10 px-3 py-1 text-xs font-semibold text-zinc-400 ring-1 ring-inset ring-zinc-500/20">
          Cancelada
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-500/10 px-3 py-1 text-xs font-semibold text-zinc-400 ring-1 ring-inset ring-zinc-500/20">
        Plano gratuito
      </span>
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-borda-padrao bg-superficie-elevada p-6 shadow-sm sm:p-8">
      {errorMessage && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-950/40 p-4 text-sm text-rose-300">
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <p className="font-semibold">Erro no faturamento</p>
            <p className="text-xs text-rose-300/80">{errorMessage}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col justify-between gap-6 border-b border-borda-padrao pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="text-xl font-bold text-texto-primario sm:text-2xl">
              {isPremiumActive || isTrial ? 'Produtor Premium' : 'Plano gratuito'}
            </h3>
            {getStatusBadge()}
          </div>
          <p className="mt-1 text-xs text-texto-secundario sm:text-sm">
            Organização: <strong className="text-texto-primario">{organizationName}</strong>
          </p>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-2xl font-extrabold text-texto-primario sm:text-3xl">
            {isPremiumActive ? 'R$ 97,00' : isTrial ? 'R$ 0,00' : 'R$ 0,00'}
            <span className="text-xs font-normal text-texto-secundario sm:text-sm"> / mês</span>
          </div>
          <p className="text-xs text-texto-suave">
            {isPremiumActive
              ? 'Cobrança mensal recorrente via Mercado Pago'
              : isTrial
                ? `Período de teste sem cobrança (${entitlement.trialDaysLeft} dias restantes)`
                : 'Recursos essenciais de gestão rural'}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex items-start gap-3 rounded-xl border border-borda-suave bg-superficie-base p-4">
          <Calendar className="mt-0.5 h-5 w-5 text-verde-500" />
          <div>
            <p className="text-xs font-medium text-texto-suave">
              {isTrial ? 'Fim do teste gratuito' : 'Próxima renovação'}
            </p>
            <p className="text-sm font-semibold text-texto-primario">
              {isTrial && entitlement.trialEnd
                ? formatarDataExtenso(entitlement.trialEnd)
                : entitlement.currentPeriodEnd
                  ? formatarDataExtenso(entitlement.currentPeriodEnd)
                  : 'Sem data de renovação'}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-borda-suave bg-superficie-base p-4">
          <CreditCard className="mt-0.5 h-5 w-5 text-verde-500" />
          <div>
            <p className="text-xs font-medium text-texto-suave">Método de pagamento</p>
            <p className="text-sm font-semibold text-texto-primario">
              {subscription?.mercadopago_preapproval_id
                ? 'Cartão de crédito (Mercado Pago)'
                : 'Nenhum cartão cadastrado'}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-borda-suave bg-superficie-base p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-verde-500" />
          <div>
            <p className="text-xs font-medium text-texto-suave">Garantia e cancelamento</p>
            <p className="text-sm font-semibold text-texto-primario">
              Cancele quando quiser, sem fidelidade
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-borda-padrao pt-6 sm:flex-row">
        <div className="flex items-center gap-2 text-xs text-texto-suave">
          <ShieldCheck className="h-4 w-4 text-verde-500" />
          <span>Pagamentos protegidos com criptografia de 256 bits pelo Mercado Pago.</span>
        </div>

        {!isPremiumActive && (
          <button
            type="button"
            onClick={handleCheckout}
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-verde-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-verde-500 focus:outline-none focus:ring-2 focus:ring-verde-400 focus:ring-offset-2 disabled:opacity-60 sm:w-auto"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Iniciando Mercado Pago...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {isTrial ? 'Assinar produtor premium agora' : 'Fazer upgrade para premium'}
                <ExternalLink className="h-4 w-4" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
