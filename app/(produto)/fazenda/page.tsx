import { Suspense } from 'react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { getActiveFarm } from '@/lib/product/server';
import { getFarmOverviewAction } from '@/app/actions/overview.actions';
import { SectionHeader } from '@/components/product/section-header';
import { Metric } from '@/components/product/metric';
import { FarmSummary } from '@/components/product/farm-summary';
import { AskOlho } from '@/components/product/ask-olho';
import { EmptyState } from '@/components/product/empty-state';
import { ErrorState } from '@/components/product/error-state';

export const metadata = { title: 'Fazenda | OLHO' };

async function FazendaContent({ farmId }: { farmId: string }) {
  const res = await getFarmOverviewAction(farmId);
  if (!res.success || !res.data) {
    return <ErrorState text="Não foi possível carregar os dados da propriedade." retryHref="/fazenda" />;
  }
  const overview = res.data;
  if (!overview.farm) {
    return (
      <EmptyState
        title="Cadastre sua propriedade."
        text="Informe os dados da fazenda para ver o resumo aqui."
        actionHref="/dashboard/localizacao"
        actionLabel="Cadastrar propriedade"
      />
    );
  }
  return (
    <div className="space-y-6">
      <FarmSummary farm={overview.farm} herdTotal={overview.herdTotal} areasTotal={overview.areasTotal} />

      <AskOlho farmId={farmId} />

      <section aria-label="Recursos">
        <SectionHeader title="Recursos" />
        <div className="grid grid-cols-2 gap-3">
          <Metric label="Rebanho ativo" value={`${overview.herdTotal.toLocaleString('pt-BR')} cabeças`} hint="Brincos com situação ativa" />
          <Metric label="Áreas mapeadas" value={String(overview.areasTotal)} hint="Piquetes, lavouras e reservas" />
          <Metric label="Documentos" value={String(overview.documentsTotal)} hint={`${overview.documentsExpiring} vencendo em 30 dias`} />
          <Metric
            label="Área produtiva"
            value={
              overview.farm.productive_area_hectares != null
                ? `${Number(overview.farm.productive_area_hectares).toLocaleString('pt-BR')} ha`
                : '—'
            }
          />
        </div>
      </section>

      <section aria-label="Gerenciar">
        <SectionHeader title="Gerenciar" />
        <div className="grid gap-2">
          {[
            ['Rebanho completo', '/dashboard/rebanho'],
            ['Mapa e áreas', '/dashboard/smart-map'],
            ['Documentos e vigências', '/dashboard/documentos'],
            ['Dados da propriedade', '/dashboard/localizacao'],
          ].map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-12 items-center rounded-xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] px-4 text-sm font-semibold hover:bg-[var(--olho-paper-200)]/60"
            >
              {label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export default async function FazendaPage() {
  const { farm } = await getActiveFarm();
  if (!farm) {
    return (
      <EmptyState
        title="Cadastre sua propriedade."
        text="Informe os dados da fazenda para ver o resumo aqui."
        actionHref="/dashboard/localizacao"
        actionLabel="Cadastrar propriedade"
      />
    );
  }
  return (
    <Suspense
      fallback={
        <div className="space-y-3" role="status" aria-label="Carregando">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      }
    >
      <FazendaContent farmId={farm.id} />
    </Suspense>
  );
}
