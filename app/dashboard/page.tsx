import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { HerdService } from '@/lib/services/herd.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { WeatherService } from '@/lib/services/weather.service';
import { formatarMoeda, formatarData } from '@/lib/utils/formatters';
import {
  generateMorningBrief,
} from '@/lib/ai/morning-brief-engine';
import {
  detectAttentionAlerts,
} from '@/lib/ai/attention-center-engine';
import {
  computeNextBestActions,
} from '@/lib/ai/next-best-action-engine';
import { MorningBriefCard } from '@/components/dashboard/intelligence/morning-brief-card';
import { AttentionCenterCard } from '@/components/dashboard/intelligence/attention-center-card';
import { NextBestActionCard } from '@/components/dashboard/intelligence/next-best-action-card';
import {
  LayoutDashboard,
  Receipt,
  TrendingUp,
  Beef,
  FileCheck,
  CloudSun,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { FarmIntelligenceContext } from '@/types/copilot.types';

export const metadata = {
  title: 'Visão geral | OLHO Gestão Rural',
  description: 'Cockpit operacional inteligente, indicadores zootécnicos e financeiros.',
};

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-7xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua propriedade para iniciar.
      </div>
    );
  }

  const farm = tenantContext.currentFarm;
  const financeService = new FinanceService(supabase);
  const herdService = new HerdService(supabase);
  const documentsService = new DocumentsService(supabase);
  const weatherService = new WeatherService();

  // Fetch all domain data in parallel
  const [summaryRes, animalsRes, documentsRes, entriesRes, weatherRes] = await Promise.allSettled([
    financeService.getFinancialSummary(farm.id),
    herdService.loadHerd(farm.id),
    documentsService.loadDocuments(farm.id),
    financeService.loadFinancialLedger(farm.id),
    farm.latitude && farm.longitude
      ? weatherService.fetchWeather({
          latitude: farm.latitude,
          longitude: farm.longitude,
          city: farm.municipality || 'Gurupi',
          state: farm.state_code || 'TO',
        })
      : Promise.resolve(null),
  ]);

  const summary =
    summaryRes.status === 'fulfilled'
      ? summaryRes.value
      : { totalRevenue: 0, totalExpenses: 0, netResult: 0, topCategories: [], monthlyFlow: [] };

  const animals = animalsRes.status === 'fulfilled' ? animalsRes.value : [];
  const herdMetrics = herdService.calculateHerdMetrics(animals, farm.pasture_hectares ?? farm.area_hectares);
  const documents = documentsRes.status === 'fulfilled' ? documentsRes.value : [];
  const entries = entriesRes.status === 'fulfilled' ? entriesRes.value : [];
  const weather = weatherRes.status === 'fulfilled' ? weatherRes.value : null;

  // Build unified intelligence context
  const intelligenceContext: FarmIntelligenceContext = {
    farm,
    profile: tenantContext.userProfile,
    financeSummary: summary,
    entries,
    animals,
    herdMetrics,
    documents,
    weather,
  };

  // Run pure agricultural intelligence engines
  const morningBrief = generateMorningBrief(intelligenceContext);
  const attentionAlerts = detectAttentionAlerts(intelligenceContext);
  const nextBestActions = computeNextBestActions(intelligenceContext);

  const expiringDocs = documents.filter((d) => d.status === 'expiring_soon' || d.status === 'expired');

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <LayoutDashboard className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Cockpit operacional • {farm.name}
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Resumo consolidado da safra, rebanho, compliance e agrometeorologia em tempo real.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/lancar-nf"
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Lançar NF</span>
          </Link>
          <Link
            href="/dashboard/copilot"
            className="flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-300"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>Copilot Agro</span>
          </Link>
        </div>
      </div>

      {/* 1. Morning Brief Executive Digest (Farm Health Score 0-100) */}
      <MorningBriefCard brief={morningBrief} />

      {/* 2. Prescriptive Next Best Action Card */}
      {nextBestActions.length > 0 && <NextBestActionCard actions={nextBestActions} />}

      {/* 3. Fast KPI Top Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Rebanho Ativo */}
        <Link
          href="/dashboard/rebanho"
          className="group rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-500/50 dark:border-stone-800 dark:bg-stone-900/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Rebanho ativo
            </span>
            <Beef className="h-4 w-4 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition" />
          </div>
          <div className="mt-3 text-2xl font-black text-stone-900 dark:text-white">
            {herdMetrics.totalActive} <span className="text-xs font-semibold text-stone-500">cab</span>
          </div>
          <p className="mt-1 text-[11px] text-stone-400">
            Lotação: {herdMetrics.stockingRateUA} UA/ha
          </p>
        </Link>

        {/* Saldo Operacional */}
        <Link
          href="/dashboard/financeiro"
          className="group rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-500/50 dark:border-stone-800 dark:bg-stone-900/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Resultado líquido
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition" />
          </div>
          <div className={`mt-3 text-2xl font-black ${summary.netResult >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {formatarMoeda(summary.netResult)}
          </div>
          <p className="mt-1 text-[11px] text-stone-400">
            Receitas: {formatarMoeda(summary.totalRevenue)}
          </p>
        </Link>

        {/* Clima & Pulverização */}
        <Link
          href="/dashboard/clima"
          className="group rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-500/50 dark:border-stone-800 dark:bg-stone-900/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Clima na sede
            </span>
            <CloudSun className="h-4 w-4 text-amber-500 group-hover:scale-110 transition" />
          </div>
          <div className="mt-3 text-2xl font-black text-stone-900 dark:text-white">
            {weather?.current.temperatureC ?? '--'}°C
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-stone-500 truncate dark:text-stone-400">
            {weather?.spraying.canSprayNow ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Pulverização favorável</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Janela restrita</span>
              </>
            )}
          </div>
        </Link>

        {/* Compliance e Alertas */}
        <Link
          href="/dashboard/documentos"
          className="group rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-500/50 dark:border-stone-800 dark:bg-stone-900/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Compliance ambiental
            </span>
            <FileCheck className="h-4 w-4 text-blue-500 group-hover:scale-110 transition" />
          </div>
          <div className="mt-3 text-2xl font-black text-stone-900 dark:text-white">
            {documents.length} <span className="text-xs font-semibold text-stone-500">docs</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-stone-500 truncate dark:text-stone-400">
            {expiringDocs.length > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{expiringDocs.length} {expiringDocs.length === 1 ? 'vencimento próximo' : 'vencimentos próximos'}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Todos os documentos em dia</span>
              </>
            )}
          </div>
        </Link>
      </div>

      {/* 4. Main Operational Grid: Recent Invoices & Attention Center */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Invoices (2 cols) */}
        <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900/50 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-stone-200/80 pb-4 dark:border-stone-800">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                Últimos lançamentos financeiros
              </h3>
            </div>
            <Link
              href="/dashboard/financeiro"
              className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              <span>Ver todos</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {entries.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-400">
              Nenhum lançamento financeiro registrado. Utilize a tela &quot;Lançar NF&quot; para importar notas fiscais.
            </div>
          ) : (
            <div className="mt-3 divide-y divide-stone-100 dark:divide-stone-800">
              {entries.slice(0, 6).map((e) => (
                <div key={e.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-stone-900 dark:text-white">
                        {e.document_number}
                      </span>
                      <span className="text-[10px] rounded-md bg-stone-100 px-1.5 py-0.2 font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                        {e.category_name || 'Geral'}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {e.party_name || 'Sem fornecedor'} • {formatarData(e.issue_date)}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className={`text-xs font-bold ${e.entry_type === 'revenue' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {formatarMoeda(e.total_amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Attention Center Feed (1 col) */}
        <div className="lg:col-span-1">
          <AttentionCenterCard alerts={attentionAlerts} />
        </div>
      </div>
    </div>
  );
}
