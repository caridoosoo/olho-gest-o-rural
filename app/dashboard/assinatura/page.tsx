import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getOrganizationEntitlement } from '@/lib/entitlements/entitlement.service';
import { TrialBanner } from '@/components/dashboard/billing/trial-banner';
import { SubscriptionCard } from '@/components/dashboard/billing/subscription-card';
import { PlanComparison } from '@/components/dashboard/billing/plan-comparison';
import { CheckCircle2, History, HelpCircle, Shield, CreditCard, RefreshCcw } from 'lucide-react';
import { formatarDataExtenso } from '@/lib/utils/formatters';
import type { Subscription, SubscriptionEvent } from '@/types/subscription.types';

interface AssinaturaPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export const metadata = {
  title: 'Assinatura e faturamento | OLHO Gestão Rural',
  description: 'Gerencie o plano da sua fazenda, forma de pagamento e histórico de faturamento.',
};

export default async function AssinaturaPage({ searchParams }: AssinaturaPageProps) {
  const resolvedParams = await searchParams;
  const billingSuccess = resolvedParams.billing === 'success';

  const supabase = await createClient();

  // 1. Authenticate user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/assinatura');
  }

  // 2. Fetch User Organization
  // Priority: organizations created by user or linked via farm_members
  let organizationId: string | null = null;
  let organizationName = 'Minha Propriedade';

  const { data: createdOrg } = await (supabase as any)
    .from('organizations')
    .select('id, name')
    .eq('created_by', user.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (createdOrg) {
    organizationId = createdOrg.id;
    organizationName = createdOrg.name;
  } else {
    const { data: memberOrg } = await (supabase as any)
      .from('farm_members')
      .select('farms!inner(organization_id, organizations!inner(id, name))')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1)
      .maybeSingle();

    if (memberOrg?.farms?.organizations) {
      const orgData = memberOrg.farms.organizations as unknown as { id: string; name: string };
      organizationId = orgData.id;
      organizationName = orgData.name;
    }
  }

  // If no organization exists yet for this user, auto-provision default fallback organization
  if (!organizationId) {
    const { data: newOrg } = await (supabase as any)
      .from('organizations')
      .insert({
        name: 'Fazenda Principal',
        created_by: user.id,
      })
      .select('id, name')
      .single();

    if (newOrg) {
      organizationId = newOrg.id;
      organizationName = newOrg.name;
    }
  }

  if (!organizationId) {
    throw new Error('Não foi possível identificar ou provisionar a organização do usuário.');
  }

  // 3. Fetch Entitlement, Subscriptions, and Audit Events
  const entitlement = await getOrganizationEntitlement(organizationId, supabase);

  const { data: subData } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('organization_id', organizationId)
    .maybeSingle();

  const subscription = subData as Subscription | null;

  const { data: eventsData } = await supabase
    .from('subscription_events')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })
    .limit(10);

  const billingEvents = (eventsData || []) as unknown as SubscriptionEvent[];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-texto-primario sm:text-3xl">
          Assinatura e faturamento
        </h1>
        <p className="mt-2 text-sm text-texto-secundario">
          Gerencie o plano da sua propriedade, formas de pagamento e acompanhe seu histórico
          financeiro.
        </p>
      </div>

      {/* Success Notice after Mercado Pago return */}
      {billingSuccess && (
        <div className="flex items-start gap-3.5 rounded-2xl border border-emerald-500/30 bg-emerald-950/40 p-5 text-emerald-300 shadow-sm">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
          <div>
            <h3 className="font-bold text-emerald-200">
              Assinatura iniciada com sucesso no Mercado Pago!
            </h3>
            <p className="mt-1 text-xs text-emerald-300/90 sm:text-sm">
              Sua assinatura está sendo sincronizada. O acesso aos recursos Premium (Copilot Agro,
              relatórios e multi-fazenda) é atualizado automaticamente assim que a operadora
              confirmar a autorização.
            </p>
          </div>
        </div>
      )}

      {/* Trial Status Banner */}
      <TrialBanner entitlement={entitlement} />

      {/* Current Subscription Card */}
      <SubscriptionCard
        subscription={subscription}
        entitlement={entitlement}
        organizationId={organizationId}
        organizationName={organizationName}
      />

      {/* Plans Comparison */}
      <PlanComparison entitlement={entitlement} organizationId={organizationId} />

      {/* Billing Events & Audit Log */}
      <div className="rounded-2xl border border-borda-padrao bg-superficie-elevada p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3 border-b border-borda-padrao pb-4">
          <History className="h-5 w-5 text-verde-500" />
          <div>
            <h3 className="text-lg font-bold text-texto-primario">Histórico de faturamento</h3>
            <p className="text-xs text-texto-secundario">
              Registro auditável e imutável de transações e alterações de status da assinatura.
            </p>
          </div>
        </div>

        {billingEvents.length === 0 ? (
          <div className="py-8 text-center text-xs text-texto-suave sm:text-sm">
            Nenhum evento de faturamento registrado até o momento.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-borda-suave overflow-hidden">
            {billingEvents.map((evt) => (
              <div
                key={evt.id}
                className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-texto-primario">
                      {evt.event_type === 'preapproval_updated' || evt.event_type === 'updated'
                        ? 'Atualização de assinatura'
                        : evt.event_type === 'created'
                          ? 'Assinatura criada'
                          : evt.event_type}
                    </span>
                    <span className="rounded-full bg-superficie-base px-2.5 py-0.5 text-xs text-texto-secundario">
                      Status: {evt.new_status}
                    </span>
                  </div>
                  <p className="text-xs text-texto-suave">ID: {evt.id}</p>
                </div>

                <div className="text-left text-xs text-texto-suave sm:text-right">
                  {formatarDataExtenso(evt.created_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAQ & Security Assurance */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-borda-suave bg-superficie-elevada p-5">
          <div className="flex items-center gap-2.5 text-verde-500">
            <CreditCard className="h-5 w-5" />
            <h4 className="font-semibold text-texto-primario">Cobrança transparente</h4>
          </div>
          <p className="mt-2 text-xs text-texto-secundario leading-relaxed">
            R$ 97,00 cobrados mensalmente de forma automática. Sem taxas ocultas, sem surpresas na
            sua fatura.
          </p>
        </div>

        <div className="rounded-xl border border-borda-suave bg-superficie-elevada p-5">
          <div className="flex items-center gap-2.5 text-verde-500">
            <RefreshCcw className="h-5 w-5" />
            <h4 className="font-semibold text-texto-primario">Cancele quando quiser</h4>
          </div>
          <p className="mt-2 text-xs text-texto-secundario leading-relaxed">
            Sem contrato de fidelidade. Você pode pausar ou cancelar sua assinatura a qualquer
            momento com um clique.
          </p>
        </div>

        <div className="rounded-xl border border-borda-suave bg-superficie-elevada p-5">
          <div className="flex items-center gap-2.5 text-verde-500">
            <Shield className="h-5 w-5" />
            <h4 className="font-semibold text-texto-primario">Segurança Mercado Pago</h4>
          </div>
          <p className="mt-2 text-xs text-texto-secundario leading-relaxed">
            Seus dados financeiros não ficam armazenados nos servidores do OLHO. Toda a transação é
            processada pelo Mercado Pago.
          </p>
        </div>
      </div>
    </div>
  );
}
