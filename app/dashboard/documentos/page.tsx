import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { DocumentCardGrid } from '@/components/dashboard/documents/document-card-grid';
import { FileCheck } from 'lucide-react';

export const metadata = {
  title: 'Documentos e compliance | OLHO Gestão Rural',
  description: 'Controle de certidões, licenças, CAR, ITR, CCIR e prazos de validade.',
};

export default async function DocumentosPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/documentos');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-7xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua fazenda para gerenciar documentos de compliance.
      </div>
    );
  }

  const documentsService = new DocumentsService(supabase);
  const documents = await documentsService.loadDocuments(tenantContext.currentFarm.id);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <FileCheck className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Documentos e compliance ambiental/fundiário
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Acompanhe certidões, licenças ambientais, CAR, ITR e vencimentos estatutários na{' '}
            <strong className="text-stone-700 dark:text-stone-200">{tenantContext.currentFarm.name}</strong>.
          </p>
        </div>
      </div>

      <DocumentCardGrid
        farmId={tenantContext.currentFarm.id}
        initialDocuments={documents}
      />
    </div>
  );
}
