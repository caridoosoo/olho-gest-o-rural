import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { ArrowRight, Beef, CloudSun, FileCheck, Receipt, TrendingUp } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { HerdService } from '@/lib/services/herd.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { WeatherService } from '@/lib/services/weather.service';
import { formatarMoeda, formatarData } from '@/lib/utils/formatters';
import { PulseHeader, SignalTile, DecisionStrip, EvidencePanel, HorizonTimeline, HorizonPoint, QuietEmptyState } from '@/components/dashboard/olho';

export const metadata = { title: 'Visão geral | OLHO Gestão Rural', description: 'Pulso operacional da fazenda.' };

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/login');
  const preferredFarmId = (await cookies()).get('olho_active_farm_id')?.value;
  const tenant = await new TenantService(supabase).getTenantContext(preferredFarmId);
  const farm = tenant.currentFarm;
  if (!farm) return <QuietEmptyState title="Sua fazenda ainda não está conectada" description="Cadastre uma propriedade para acompanhar caixa, documentos, clima e rebanho em um só lugar." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />;

  const finance = new FinanceService(supabase); const herd = new HerdService(supabase); const documentsService = new DocumentsService(supabase); const weatherService = new WeatherService();
  const [summaryResult, animalsResult, documentsResult, entriesResult, weatherResult] = await Promise.allSettled([
    finance.getFinancialSummary(farm.id), herd.loadHerd(farm.id), documentsService.loadDocuments(farm.id), finance.loadFinancialLedger(farm.id),
    farm.latitude && farm.longitude ? weatherService.fetchWeather({ latitude: farm.latitude, longitude: farm.longitude, city: farm.municipality || '', state: farm.state_code || '' }) : Promise.resolve(null),
  ]);
  const summary = summaryResult.status === 'fulfilled' ? summaryResult.value : null;
  const animals = animalsResult.status === 'fulfilled' ? animalsResult.value : [];
  const documents = documentsResult.status === 'fulfilled' ? documentsResult.value : [];
  const entries = entriesResult.status === 'fulfilled' ? entriesResult.value : [];
  const weather = weatherResult.status === 'fulfilled' ? weatherResult.value : null;
  const herdMetrics = herd.calculateHerdMetrics(animals, farm.pasture_hectares ?? farm.area_hectares);
  const attentionDoc = documents.find((doc) => doc.status === 'expired' || doc.status === 'expiring_soon');
  const hasSignals = Boolean(summary || animals.length || documents.length || weather);

  return <div className="mx-auto max-w-[1240px] space-y-7">
    <PulseHeader eyebrow="Pulso de campo · hoje" title={`Veja o que mudou em ${farm.name}`} context="Uma leitura contínua da operação para decidir o próximo movimento com segurança." action={{ href: '/dashboard/lancar-nf', label: 'Registrar NF', icon: Receipt }} />
    {attentionDoc && <DecisionStrip title={`${attentionDoc.document_type} pede atenção`} cause={attentionDoc.status === 'expired' ? 'O documento está vencido e pode interromper uma operação.' : 'A validade está próxima do fim.'} impact="Atualize a evidência antes de usar este cadastro." actionLabel="Abrir documentos" actionHref="/dashboard/documentos" tone={attentionDoc.status === 'expired' ? 'risk' : 'attention'} />}
    {!hasSignals && <QuietEmptyState title="Ainda não há sinais para ler" description="Quando a primeira nota, documento, animal ou coordenada chegar, o pulso da fazenda aparece aqui." action={{ href: '/dashboard/lancar-nf', label: 'Começar pelo primeiro registro' }} />}
    <div className="grid gap-px overflow-hidden rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-line)] sm:grid-cols-2 xl:grid-cols-4">
      <SignalTile label="Resultado líquido" value={summary ? formatarMoeda(summary.netResult) : '—'} detail={summary ? `Receitas ${formatarMoeda(summary.totalRevenue)} · despesas ${formatarMoeda(summary.totalExpenses)}` : 'Aguardando lançamentos financeiros'} tone={summary && summary.netResult >= 0 ? 'healthy' : 'context'} icon={TrendingUp} href="/dashboard/financeiro" />
      <SignalTile label="Rebanho ativo" value={animals.length ? `${herdMetrics.totalActive} cab.` : '—'} detail={animals.length ? `${herdMetrics.averageWeightKg || 'Peso não informado'} kg de peso médio` : 'Registre animais para acompanhar o lote'} tone={animals.length ? 'healthy' : 'context'} icon={Beef} href="/dashboard/rebanho" />
      <SignalTile label="Condição agora" value={weather ? `${weather.current.temperatureC}°C` : '—'} detail={weather ? weather.current.weatherDescription : 'Adicione coordenadas para consultar o clima'} tone={weather ? 'context' : 'context'} icon={CloudSun} href="/dashboard/clima" />
      <SignalTile label="Documentos" value={documents.length ? `${documents.length}` : '—'} detail={documents.length ? `${documents.filter((doc) => doc.status === 'valid').length} dentro da validade` : 'Nenhuma evidência cadastrada'} tone={attentionDoc ? 'attention' : documents.length ? 'healthy' : 'context'} icon={FileCheck} href="/dashboard/documentos" />
    </div>
    <div className="grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
      <section className="olho-surface p-5 sm:p-6"><div className="flex items-end justify-between gap-4"><div><p className="olho-kicker">Últimos movimentos</p><h2 className="mt-2 text-xl font-semibold tracking-tight">O que entrou no livro</h2></div><a href="/dashboard/financeiro" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--olho-pine-700)] hover:underline">Ver financeiro <ArrowRight className="h-3.5 w-3.5" /></a></div>{entries.length === 0 ? <div className="pt-8"><QuietEmptyState title="Nenhum lançamento ainda" description="Importe uma NF ou lance uma movimentação manual para formar o histórico da fazenda." action={{ href: '/dashboard/lancar-nf', label: 'Registrar primeiro movimento' }} /></div> : <div className="mt-5 divide-y divide-[var(--olho-line)]">{entries.slice(0, 6).map((entry) => <div key={entry.id} className="flex items-center justify-between gap-4 py-3"><div className="min-w-0"><p className="olho-data truncate text-xs font-semibold">{entry.document_number}</p><p className="mt-1 truncate text-xs text-[var(--olho-ink-600)]">{entry.party_name || 'Sem fornecedor'} · {entry.issue_date ? formatarData(entry.issue_date) : 'Data não informada'}</p></div><p className={`olho-data shrink-0 text-sm font-semibold ${entry.entry_type === 'revenue' ? 'text-[var(--olho-pine-700)]' : 'text-[var(--olho-clay-600)]'}`}>{formatarMoeda(entry.total_amount)}</p></div>)}</div>}</section>
      <div className="space-y-4"><EvidencePanel source="cadastro OLHO" timestamp={farm.updated_at ? formatarData(farm.updated_at) : undefined} href="/dashboard/localizacao">{farm.municipality ? `${farm.municipality}/${farm.state_code}` : 'Localização da fazenda ainda não informada'}</EvidencePanel>{weather && <EvidencePanel source="serviço meteorológico" timestamp={weather.lastUpdated ? formatarData(weather.lastUpdated) : undefined} href="/dashboard/clima">{weather.spraying.recommendation}</EvidencePanel>}<div className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-pine-900)] p-5 text-white"><p className="olho-kicker !text-[var(--olho-sage-200)]">Próxima leitura</p><HorizonTimeline><HorizonPoint label="Agora" active>Estado capturado pela operação.</HorizonPoint><HorizonPoint label="Contexto">Compare com o histórico disponível.</HorizonPoint><HorizonPoint label="Ação">Abra o registro que pede decisão.</HorizonPoint></HorizonTimeline></div></div>
    </div>
  </div>;
}
