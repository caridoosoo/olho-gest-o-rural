import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { FolderTree } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { CategoryAccordion } from '@/components/dashboard/finance/category-accordion';
import { PulseHeader, QuietEmptyState } from '@/components/dashboard/olho';
export const metadata = { title: 'Categorias contábeis | OLHO Gestão Rural', description: 'Plano de contas e subitens da propriedade.' };
export default async function CategoriasPage() { const supabase = await createClient(); const { data: { user }, error } = await supabase.auth.getUser(); if (error || !user) redirect('/login?next=/dashboard/categorias'); const tenant = await new TenantService(supabase).getTenantContext((await cookies()).get('olho_active_farm_id')?.value); const farm = tenant.currentFarm; if (!farm) return <QuietEmptyState title="Cadastre uma fazenda para abrir as categorias" description="O plano de contas acompanha o contexto da propriedade ativa." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />; const service = new FinanceService(supabase); const [categories, entries] = await Promise.all([service.loadCategoriesAndCustomItems(farm.id), service.loadFinancialLedger(farm.id)]); return <div className="mx-auto max-w-[1240px] space-y-7"><PulseHeader eyebrow="Financeiro · estrutura de classificação" title="Categorias que dão contexto ao caixa" context={`Plano de contas e subitens usados em ${farm.name}.`} action={{ href: '/dashboard/itens-manuais', label: 'Gerenciar itens' }} />{categories.length === 0 ? <QuietEmptyState title="Nenhuma categoria disponível" description="As categorias aparecem quando a configuração financeira da fazenda estiver pronta." /> : <CategoryAccordion categories={categories} entries={entries} />}</div>; }
