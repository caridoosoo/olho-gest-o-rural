import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { Beef } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { HerdService } from '@/lib/services/herd.service';
import { HerdKPICards } from '@/components/dashboard/herd/herd-kpi-cards';
import { AnimalTable } from '@/components/dashboard/herd/animal-table';
import { PulseHeader, QuietEmptyState } from '@/components/dashboard/olho';

export const metadata = { title: 'Rebanho | OLHO Gestão Rural', description: 'Animais, lotes, peso e manejo.' };

export default async function RebanhoPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/login?next=/dashboard/rebanho');
  const tenant = await new TenantService(supabase).getTenantContext((await cookies()).get('olho_active_farm_id')?.value);
  const farm = tenant.currentFarm;
  if (!farm) return <QuietEmptyState title="Cadastre uma fazenda para abrir o rebanho" description="Os animais precisam de uma propriedade ativa para manter o contexto zootécnico." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />;
  const service = new HerdService(supabase);
  const animals = await service.loadHerd(farm.id);
  const metrics = service.calculateHerdMetrics(animals, farm.pasture_hectares ?? farm.area_hectares);
  return <div className="mx-auto max-w-[1240px] space-y-7"><PulseHeader eyebrow="Rebanho · lote, peso e movimento" title="Acompanhe o rebanho por indivíduo" context={`Registro zootécnico ligado à operação de ${farm.name}.`} action={{ href: '/dashboard/rebanho', label: 'Atualizar dados', icon: Beef }} />{animals.length === 0 ? <QuietEmptyState title="Nenhum animal cadastrado" description="Registre o primeiro animal para acompanhar lote, categoria, peso e taxa de lotação." action={{ href: '/dashboard/rebanho', label: 'Adicionar animal' }} /> : <><HerdKPICards metrics={metrics} /><AnimalTable farmId={farm.id} initialAnimals={animals} /></>}</div>;
}
