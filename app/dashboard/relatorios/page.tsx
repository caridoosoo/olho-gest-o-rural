import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { FileSpreadsheet } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { ReportsView } from '@/components/dashboard/reports/reports-view';
import { PulseHeader, QuietEmptyState } from '@/components/dashboard/olho';
export const metadata = { title: 'Relatórios | OLHO Gestão Rural', description: 'Leituras financeiras e exportações confiáveis.' };
export default async function RelatoriosPage() { const supabase = await createClient(); const { data: { user }, error } = await supabase.auth.getUser(); if (error || !user) redirect('/login?next=/dashboard/relatorios'); const farm = (await new TenantService(supabase).getTenantContext((await cookies()).get('olho_active_farm_id')?.value)).currentFarm; if (!farm) return <QuietEmptyState title="Cadastre uma fazenda para gerar relatórios" description="Os relatórios precisam de uma propriedade ativa e de registros reais." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />; const service = new FinanceService(supabase); const [entries, categories] = await Promise.all([service.loadFinancialLedger(farm.id), service.loadCategoriesAndCustomItems(farm.id)]); return <div className="mx-auto max-w-[1240px] space-y-7"><PulseHeader eyebrow="Relatórios · leitura e exportação" title="Transforme registros em uma leitura confiável" context={`Filtros e exportações do livro financeiro de ${farm.name}.`} action={{ href: '/dashboard/financeiro', label: 'Abrir financeiro' }} />{entries.length === 0 ? <QuietEmptyState title="Ainda não há dados para relatório" description="Registre uma NF ou movimento financeiro para criar a primeira leitura exportável." action={{ href: '/dashboard/lancar-nf', label: 'Registrar NF' }} /> : <ReportsView initialEntries={entries} categories={categories} farmName={farm.name} />}</div>; }
