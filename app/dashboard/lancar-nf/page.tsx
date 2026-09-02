import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { Receipt } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { InvoicePageClient } from '@/components/dashboard/finance/invoice-page-client';
import { PulseHeader, HorizonTimeline, HorizonPoint, QuietEmptyState } from '@/components/dashboard/olho';

export const metadata = { title: 'Lançar nota fiscal | OLHO Gestão Rural', description: 'Registre uma nota fiscal e confira os dados antes de gravar.' };

export default async function LancarNFPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/login?next=/dashboard/lancar-nf');
  const preferredFarmId = (await cookies()).get('olho_active_farm_id')?.value;
  const tenant = await new TenantService(supabase).getTenantContext(preferredFarmId);
  if (!tenant.currentFarm) return <QuietEmptyState title="Cadastre uma fazenda antes de lançar" description="Cada nota precisa estar ligada a uma propriedade ativa para manter a rastreabilidade." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />;
  const categories = await new FinanceService(supabase).loadCategoriesAndCustomItems(tenant.currentFarm.id);
  return <div className="mx-auto max-w-[1080px] space-y-7"><PulseHeader eyebrow="Entrada operacional · documento fiscal" title="Lançar nota fiscal" context={`Confira a origem, o valor e a categoria antes de registrar no livro de ${tenant.currentFarm.name}.`} action={{ href: '/dashboard/financeiro', label: 'Ver financeiro' }} /><div className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] px-5 py-4 sm:px-6"><p className="olho-kicker">Trilho de conferência</p><HorizonTimeline><HorizonPoint label="1 · Arquivo" active>XML da NF-e (PDF exige preenchimento manual).</HorizonPoint><HorizonPoint label="2 · Dados">Revise o que foi extraído.</HorizonPoint><HorizonPoint label="3 · Registro">Confirme para lançar no livro.</HorizonPoint></HorizonTimeline></div><InvoicePageClient farmId={tenant.currentFarm.id} categories={categories} /></div>;
}
