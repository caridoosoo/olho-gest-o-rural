import React from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import { DashboardShell } from '@/components/dashboard/shell/dashboard-shell';

export const metadata = {
  title: 'Dashboard | OLHO Gestão Rural',
  description: 'Gestão agropecuária inteligente, financeira, zootécnica e climática.',
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;

  const tenantService = new TenantService(supabase);
  const tenantContext = await tenantService.getTenantContext(preferredFarmId);

  return (
    <DashboardShell
      farms={tenantContext.farms}
      currentFarm={tenantContext.currentFarm}
      currentRole={tenantContext.currentRole}
    >
      {children}
    </DashboardShell>
  );
}
