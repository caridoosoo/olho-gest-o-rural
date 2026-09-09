import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { getActiveFarm } from '@/lib/product/server';
import { getFarmOverviewAction, getPendingActionsAction } from '@/app/actions/overview.actions';
import { farmSituationLine, greetingForHour } from '@/lib/product/labels';
import { formatarMoeda } from '@/lib/utils/formatters';
import { SectionHeader } from '@/components/product/section-header';
import { Metric } from '@/components/product/metric';
import { AttentionList } from '@/components/product/attention-list';
import { AutomationBanner } from '@/components/product/automation-banner';
import { RecentJobs } from '@/components/product/recent-movements';
import { EmptyState } from '@/components/product/empty-state';
import { ErrorState } from '@/components/product/error-state';
import { AskOlho, OlhoInsights } from '@/components/product/ask-olho';
import { getRecentJobsAction } from '@/app/actions/overview.actions';
import { createClient } from '@/lib/supabase/server';
import { FinanceService } from '@/lib/services/finance.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { buildFarmInsights } from '@/lib/intelligence/insights';

export const metadata = { title: 'Início | OLHO' };

function LoadingBlock() {
  return (
    <div className="space-y-3" role="status" aria-label="Carregando">
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="h-16 rounded-2xl" />
      <Skeleton className="h-16 rounded-2xl" />
    </div>
  );
}

async function InicioContent({ farmId }: { farmId: string }) {
  const [overviewRes, actionsRes, jobsRes] = await Promise.all([
    getFarmOverviewAction(farmId),
    getPendingActionsAction(farmId),
    getRecentJobsAction(farmId, 5),
  ]);

  if (!overviewRes.success || !overviewRes.data) {
    return <ErrorState text="Não foi possível carregar a situação da fazenda." retryHref="/inicio" />;
  }
  const overview = overviewRes.data;
  const actions = actionsRes.success && actionsRes.data ? actionsRes.data : [];
  const jobs = jobsRes.success && jobsRes.data ? jobsRes.data : [];
  const pendingCount = actions.length;
  const hasAnything = overview.jobsNew > 0 || overview.monthRevenue > 0 || overview.monthExpenses > 0;

  let insights: Awaited<ReturnType<typeof buildFarmInsights>> = [];
  try {
    const supabase = await createClient();
    const [entries, docs] = await Promise.all([
      new FinanceService(supabase).loadFinancialLedger(farmId).catch(() => []),
      new DocumentsService(supabase).loadDocuments(farmId).catch(() => []),
    ]);
    insights = buildFarmInsights({
      farmId,
      farmName: overview.farm?.name ?? 'Fazenda',
      entries: entries as any,
      jobs: jobs as any,
      documents: docs as any,
    });
  } catch {
    insights = [];
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-[var(--olho-ink-600)]">{greetingForHour(new Date().getHours())}</p>
        <h1 className="mt-1 font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight">
          {farmSituationLine(pendingCount)}
        </h1>
      </div>

      <AutomationBanner connected={overview.automationConnected} lastReceivedAt={overview.automationLastReceivedAt} />

      {!hasAnything && pendingCount === 0 ? (
        <EmptyState
          title="Você ainda não tem movimentações registradas."
          text="Envie o primeiro documento para ver a situação da fazenda aqui."
          actionHref="/dashboard/lancar-nf"
          actionLabel="Enviar documento"
        />
      ) : (
        <>
          <section aria-label="Documentos">
            <SectionHeader title="Documentos" actionHref="/movimentacoes" actionLabel="Ver tudo" />
            <div className="grid grid-cols-3 gap-3">
              <Metric label="Novos" value={String(overview.jobsNew)} />
              <Metric label="Registrados" value={String(overview.jobsRegistered)} />
              <Metric label="Para revisar" value={String(overview.jobsNeedReview)} />
            </div>
          </section>

          <section aria-label="Financeiro do mês">
            <SectionHeader title="Financeiro do mês" actionHref="/dashboard/financeiro" actionLabel="Detalhes" />
            <div className="grid grid-cols-2 gap-3">
              <Metric label="Entradas" value={formatarMoeda(overview.monthRevenue)} />
              <Metric label="Saídas" value={formatarMoeda(overview.monthExpenses)} />
            </div>
          </section>
        </>
      )}

      <section aria-label="Atenção">
        <SectionHeader title="Atenção" />
        <AttentionList items={actions} />
      </section>

      {insights.length > 0 && <OlhoInsights insights={insights} />}

      <AskOlho farmId={farmId} />

      {jobs.length > 0 && (
        <section aria-label="Documentos recentes">
          <SectionHeader title="Documentos recentes" actionHref="/movimentacoes" actionLabel="Ver tudo" />
          <RecentJobs jobs={jobs} />
        </section>
      )}
    </div>
  );
}

export default async function InicioPage() {
  const { farm } = await getActiveFarm();
  if (!farm) {
    return (
      <EmptyState
        title="Nenhuma fazenda encontrada."
        text="Cadastre sua propriedade para começar."
        actionHref="/dashboard/localizacao"
        actionLabel="Cadastrar propriedade"
      />
    );
  }
  return (
    <Suspense fallback={<LoadingBlock />}>
      <InicioContent farmId={farm.id} />
    </Suspense>
  );
}
