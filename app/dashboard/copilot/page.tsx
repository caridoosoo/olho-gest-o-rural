import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { getOrganizationEntitlement } from '@/lib/entitlements/entitlement.service';
import { CopilotChat } from '@/components/dashboard/copilot/copilot-chat';
import { CopilotPaywall } from '@/components/dashboard/copilot/copilot-paywall';
import { PulseHeader, QuietEmptyState } from '@/components/dashboard/olho';
export const metadata = { title: 'Copilot | OLHO Gestão Rural', description: 'Interpretação de dados com fontes internas.' };
export default async function CopilotPage() { const supabase = await createClient(); const { data: { user }, error } = await supabase.auth.getUser(); if (error || !user) redirect('/login'); const tenant = await new TenantService(supabase).getTenantContext((await cookies()).get('olho_active_farm_id')?.value); const farm = tenant.currentFarm; if (!farm) return <QuietEmptyState title="Cadastre uma fazenda para usar o Copilot" description="A interpretação precisa de um contexto operacional e dados de origem." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />; const entitlement = await getOrganizationEntitlement(farm.organization_id, supabase); if (!entitlement.hasPremiumAccess) return <div className="mx-auto max-w-[1080px] space-y-7"><PulseHeader eyebrow="Copilot · interpretação com fontes" title="Decisões com contexto" context={`Pergunte sobre os dados disponíveis de ${farm.name}.`} /><CopilotPaywall entitlement={entitlement} /></div>; return <div className="mx-auto max-w-[1080px] space-y-7"><PulseHeader eyebrow="Copilot · interpretação com fontes" title="Decisões com contexto" context={`Respostas ligadas aos registros disponíveis de ${farm.name}.`} /><CopilotChat farm={farm} entitlement={entitlement} /></div>; }
