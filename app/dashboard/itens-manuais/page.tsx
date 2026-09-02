import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { Layers } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { CustomItemsManager } from '@/components/dashboard/finance/custom-items-manager';
import { PulseHeader, QuietEmptyState } from '@/components/dashboard/olho';
export const metadata = { title: 'Itens manuais | OLHO Gestão Rural', description: 'Insumos, produtos e serviços personalizados.' };
export default async function ItensManuaisPage() { const supabase = await createClient(); const { data: { user }, error } = await supabase.auth.getUser(); if (error || !user) redirect('/login?next=/dashboard/itens-manuais'); const farm = (await new TenantService(supabase).getTenantContext((await cookies()).get('olho_active_farm_id')?.value)).currentFarm; if (!farm) return <QuietEmptyState title="Cadastre uma fazenda para gerenciar itens" description="Itens personalizados precisam de um contexto de propriedade." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />; const categories = await new FinanceService(supabase).loadCategoriesAndCustomItems(farm.id); return <div className="mx-auto max-w-[1240px] space-y-7"><PulseHeader eyebrow="Financeiro · vocabulário da operação" title="Itens que sua equipe reconhece" context={`Cadastre insumos, produtos e serviços vinculados às contas de ${farm.name}.`} action={{ href: '/dashboard/categorias', label: 'Ver categorias' }} /><CustomItemsManager farmId={farm.id} categories={categories} /></div>; }
