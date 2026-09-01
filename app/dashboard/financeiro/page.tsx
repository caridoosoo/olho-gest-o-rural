import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { Receipt } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { FinancialSummaryCards } from '@/components/dashboard/finance/financial-summary-cards';
import { FinancialCharts } from '@/components/dashboard/finance/financial-charts';
import { FinancialLedgerTable } from '@/components/dashboard/finance/financial-ledger-table';
import { PulseHeader, QuietEmptyState } from '@/components/dashboard/olho';

export const metadata = { title: 'Financeiro | OLHO Gestão Rural', description: 'Livro financeiro e fluxo de caixa da fazenda.' };

export default async function FinanceiroPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/login?next=/dashboard/financeiro');
  const preferredFarmId = (await cookies()).get('olho_active_farm_id')?.value;
  const tenant = await new TenantService(supabase).getTenantContext(preferredFarmId);
  if (!tenant.currentFarm) return <QuietEmptyState title="Cadastre uma fazenda para abrir o financeiro" description="O livro financeiro precisa de uma propriedade ativa para organizar entradas, despesas e documentos." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />;
  const farmId = tenant.currentFarm.id;
  const finance = new FinanceService(supabase);
  const [summary, entries] = await Promise.all([finance.getFinancialSummary(farmId), finance.loadFinancialLedger(farmId)]);
  const hasData = entries.length > 0 || summary.totalRevenue > 0 || summary.totalExpenses > 0;
  return <div className="mx-auto max-w-[1240px] space-y-7"><PulseHeader eyebrow="Livro financeiro · visão consolidada" title="O caixa, com contexto para decidir" context={`Entradas, despesas e histórico auditável de ${tenant.currentFarm.name}.`} action={{ href: '/dashboard/lancar-nf', label: 'Registrar NF', icon: Receipt }} />{!hasData ? <QuietEmptyState title="O livro está pronto para o primeiro lançamento" description="Importe uma NF ou registre uma movimentação manual. O saldo e os comparativos aparecem quando houver dados reais." action={{ href: '/dashboard/lancar-nf', label: 'Lançar primeira NF' }} /> : <><FinancialSummaryCards summary={summary} /><FinancialCharts summary={summary} /><FinancialLedgerTable farmId={farmId} initialEntries={entries} /></>}</div>;
}
