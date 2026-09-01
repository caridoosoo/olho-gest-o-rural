import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { getOrganizationEntitlement } from '@/lib/entitlements/entitlement.service';
import { CopilotChat } from '@/components/dashboard/copilot/copilot-chat';
import { CopilotPaywall } from '@/components/dashboard/copilot/copilot-paywall';

export const metadata = {
  title: 'Copilot Agro | OLHO Gestão Rural',
  description: 'Assistente inteligente de tomada de decisão agropecuária, clima e finanças.',
};

export default async function CopilotPage() {
  const supabase = await createClient();

  // 1. Session Authentication
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login');
  }

  // 2. Resolve Active Farm
  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  if (!tenantContext.currentFarm) {
    return (
      <div className="mx-auto max-w-4xl py-12 text-center text-stone-500">
        Nenhuma fazenda encontrada. Cadastre sua propriedade para iniciar.
      </div>
    );
  }

  const farm = tenantContext.currentFarm;

  // 3. Evaluate Organization Premium Entitlement Server-Side
  const entitlement = await getOrganizationEntitlement(farm.organization_id, supabase);

  // 4. Render Paywall Gate if not entitled
  if (!entitlement.hasPremiumAccess) {
    return (
      <div className="mx-auto max-w-5xl py-6">
        <CopilotPaywall entitlement={entitlement} />
      </div>
    );
  }

  // 5. Render Copilot Terminal if premium active or in valid trial
  return (
    <div className="mx-auto max-w-6xl py-2">
      <CopilotChat farm={farm} entitlement={entitlement} />
    </div>
  );
}
