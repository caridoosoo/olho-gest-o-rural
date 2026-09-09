import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { getActiveFarm } from '@/lib/product/server';
import { getRecentJobsAction } from '@/app/actions/overview.actions';
import { SectionHeader } from '@/components/product/section-header';
import { RecentEntries, RecentJobs, MovementCta } from '@/components/product/recent-movements';
import { EmptyState } from '@/components/product/empty-state';
import { ErrorState } from '@/components/product/error-state';
import { createClient } from '@/lib/supabase/server';
import { FinanceService } from '@/lib/services/finance.service';
import { AskOlho } from '@/components/product/ask-olho';

export const metadata = { title: 'Movimentações | OLHO' };

async function MovimentacoesContent({ farmId }: { farmId: string }) {
  const jobsRes = await getRecentJobsAction(farmId, 20);
  if (!jobsRes.success || !jobsRes.data) {
    return <ErrorState text="Não foi possível carregar as movimentações." retryHref="/movimentacoes" />;
  }
  const jobs = jobsRes.data;

  let entries: Awaited<ReturnType<FinanceService['loadFinancialLedger']>> = [];
  try {
    const supabase = await createClient();
    entries = await new FinanceService(supabase).loadFinancialLedger(farmId);
    entries = entries.slice(0, 20);
  } catch {
    entries = [];
  }

  if (jobs.length === 0 && entries.length === 0) {
    return (
      <EmptyState
        title="Você ainda não tem movimentações registradas."
        text="Documentos enviados aparecem aqui com origem, data, valor e o que falta resolver."
        actionHref="/dashboard/lancar-nf"
        actionLabel="Enviar documento"
      />
    );
  }

  const pending = jobs.filter((j) => j.status === 'review_required' || j.status === 'failed');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight">Movimentações</h1>
        <p className="mt-1 text-sm text-[var(--olho-ink-600)]">Documentos, compras, vendas e pendências.</p>
      </div>

      <MovementCta />

      {pending.length > 0 && (
        <p className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-4 text-sm text-[var(--olho-ink-900)]">
          Há {pending.length} {pending.length === 1 ? 'documento que precisa' : 'documentos que precisam'} da sua atenção.
        </p>
      )}

      <AskOlho farmId={farmId} />

      {pending.length > 0 && (
        <section aria-label="Precisam de você">
          <SectionHeader title={`Precisam de você (${pending.length})`} />
          <RecentJobs jobs={pending} />
        </section>
      )}

      <section aria-label="Documentos">
        <SectionHeader title="Documentos" />
        {jobs.length === 0 ? (
          <p className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-4 text-sm text-[var(--olho-ink-600)]">
            Nenhum documento recebido ainda.
          </p>
        ) : (
          <RecentJobs jobs={jobs} />
        )}
      </section>

      <section aria-label="Valores">
        <SectionHeader title="Valores registrados" actionHref="/dashboard/financeiro" actionLabel="Relatórios" />
        {entries.length === 0 ? (
          <p className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-4 text-sm text-[var(--olho-ink-600)]">
            Nenhum valor registrado ainda.
          </p>
        ) : (
          <RecentEntries entries={entries} />
        )}
      </section>
    </div>
  );
}

export default async function MovimentacoesPage() {
  const { farm } = await getActiveFarm();
  if (!farm) {
    return (
      <EmptyState
        title="Cadastre sua propriedade."
        text="Informe os dados da fazenda para ver as movimentações."
        actionHref="/dashboard/localizacao"
        actionLabel="Cadastrar propriedade"
      />
    );
  }
  return (
    <Suspense
      fallback={
        <div className="space-y-3" role="status" aria-label="Carregando">
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      }
    >
      <MovimentacoesContent farmId={farm.id} />
    </Suspense>
  );
}
