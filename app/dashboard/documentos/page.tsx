import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { FileCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { DocumentCardGrid } from '@/components/dashboard/documents/document-card-grid';
import { PulseHeader, QuietEmptyState } from '@/components/dashboard/olho';
export const metadata = { title: 'Documentos | OLHO Gestão Rural', description: 'Evidências e vencimentos da propriedade.' };
export default async function DocumentosPage() { const supabase = await createClient(); const { data: { user }, error } = await supabase.auth.getUser(); if (error || !user) redirect('/login?next=/dashboard/documentos'); const farm = (await new TenantService(supabase).getTenantContext((await cookies()).get('olho_active_farm_id')?.value)).currentFarm; if (!farm) return <QuietEmptyState title="Cadastre uma fazenda para organizar documentos" description="Mantenha certidões, licenças e evidências ligadas à propriedade ativa." action={{ href: '/dashboard/localizacao', label: 'Cadastrar fazenda' }} />; const docs = await new DocumentsService(supabase).loadDocuments(farm.id); return <div className="mx-auto max-w-[1240px] space-y-7"><PulseHeader eyebrow="Evidências · validade e rastreabilidade" title="Documentos que sustentam a operação" context={`Acompanhe o que está válido, vencendo ou pendente em ${farm.name}.`} action={{ href: '/dashboard/documentos', label: 'Atualizar lista', icon: FileCheck }} />{docs.length === 0 ? <QuietEmptyState title="Nenhum documento cadastrado" description="Adicione a primeira evidência para que o OLHO possa acompanhar sua validade." action={{ href: '/dashboard/documentos', label: 'Adicionar documento' }} /> : <DocumentCardGrid farmId={farm.id} initialDocuments={docs} />}</div>; }
