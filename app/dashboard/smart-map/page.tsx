import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { Map } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { HerdService } from '@/lib/services/herd.service';
import { FarmAreasService } from '@/lib/services/farm-areas.service';
import { SmartMapView } from '@/components/dashboard/smart-map/smart-map-view';
import { PulseHeader, QuietEmptyState } from '@/components/dashboard/olho';
export const metadata = { title: 'Mapa | OLHO Gestão Rural', description: 'Localização, limites e contexto espacial.' };
export default async function SmartMapPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/login?next=/dashboard/smart-map');
  const context = await new TenantService(supabase).getTenantContext((await cookies()).get('olho_active_farm_id')?.value);
  const farm = context.currentFarm;
  if (!farm) return <QuietEmptyState title="Cadastre uma fazenda para acessar o mapa" description="O mapa precisa de uma propriedade ativa e de localização real." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />;
  const [animals, areas] = await Promise.all([
    new HerdService(supabase).loadHerd(farm.id),
    new FarmAreasService(supabase).loadAreas(farm.id),
  ]);
  const canEdit = context.currentRole === 'owner' || context.currentRole === 'manager';
  return <div className="mx-auto max-w-[1240px] space-y-7"><PulseHeader eyebrow="Mapa · localização e manejo" title="O território, ligado à operação" context={`Visualize a localização cadastrada e o contexto de manejo de ${farm.name}.`} action={{ href: '/dashboard/smart-map', label: 'Atualizar mapa', icon: Map }} />{farm.latitude == null || farm.longitude == null ? <QuietEmptyState title="Localização ainda não informada" description="Adicione coordenadas reais da fazenda para visualizar o mapa e relacionar tarefas ao território." action={{ href: '/dashboard/localizacao', label: 'Informar localização' }} /> : <SmartMapView farm={farm} animals={animals} initialAreas={areas} canEdit={canEdit} />}</div>;
}
