import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { MapPin } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { PropertyMetadataForm } from '@/components/dashboard/location/property-metadata-form';
import { PulseHeader, QuietEmptyState } from '@/components/dashboard/olho';
export const metadata = { title: 'Localização | OLHO Gestão Rural', description: 'Dados da sede, áreas e coordenadas da propriedade.' };
export default async function LocalizacaoPage() { const supabase = await createClient(); const { data: { user }, error } = await supabase.auth.getUser(); if (error || !user) redirect('/login?next=/dashboard/localizacao'); const farm = (await new TenantService(supabase).getTenantContext((await cookies()).get('olho_active_farm_id')?.value)).currentFarm; if (!farm) return <QuietEmptyState title="Nenhuma fazenda selecionada" description="Cadastre uma propriedade para configurar localização e dados registrais." action={{ href: '/cadastro', label: 'Criar fazenda' }} />; return <div className="mx-auto max-w-[1080px] space-y-7"><PulseHeader eyebrow="Fazenda · localização e contexto" title="A base territorial da operação" context={`Mantenha coordenadas, áreas e dados registrais de ${farm.name}.`} action={{ href: '/dashboard/smart-map', label: 'Abrir mapa', icon: MapPin }} /><PropertyMetadataForm farm={farm} /></div>; }
