import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { HerdService } from '@/lib/services/herd.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { TimelineFeed } from '@/components/dashboard/timeline/timeline-feed';
import { PulseHeader, QuietEmptyState } from '@/components/dashboard/olho';
export const metadata = { title: 'Linha do tempo | OLHO Gestão Rural', description: 'Histórico operacional unificado.' };
export default async function TimelinePage() { const supabase = await createClient(); const { data: { user }, error } = await supabase.auth.getUser(); if (error || !user) redirect('/login?next=/dashboard/timeline'); const farm = (await new TenantService(supabase).getTenantContext((await cookies()).get('olho_active_farm_id')?.value)).currentFarm; if (!farm) return <QuietEmptyState title="Cadastre uma fazenda para abrir a linha do tempo" description="O histórico precisa de uma propriedade ativa." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />; const [financialEntries, animals, documents] = await Promise.all([new FinanceService(supabase).loadFinancialLedger(farm.id), new HerdService(supabase).loadHerd(farm.id), new DocumentsService(supabase).loadDocuments(farm.id)]); const hasEvents = financialEntries.length || animals.length || documents.length; return <div className="mx-auto max-w-[1080px] space-y-7"><PulseHeader eyebrow="Linha de horizonte · histórico operacional" title="O passado que explica o próximo passo" context={`Registros em ordem temporal de ${farm.name}.`} action={{ href: '/dashboard/lancar-nf', label: 'Registrar movimento' }} />{!hasEvents ? <QuietEmptyState title="A linha do tempo está vazia" description="Quando um documento, animal ou lançamento for registrado, o histórico aparecerá aqui." action={{ href: '/dashboard/lancar-nf', label: 'Registrar primeiro evento' }} /> : <TimelineFeed financialEntries={financialEntries} animals={animals} documents={documents} />}</div>; }
