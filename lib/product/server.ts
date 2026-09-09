import 'server-only';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import type { Farm } from '@/types/tenant.types';

/** Contexto da fazenda ativa para as páginas do produto (server-side, RLS). */
export async function getActiveFarm(): Promise<{ farm: Farm | null; farmCount: number }> {
  const supabase = await createClient();
  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get('olho_active_farm_id')?.value;
  const tenantService = new TenantService(supabase);
  const context = await tenantService.getTenantContext(preferredFarmId);
  return { farm: context.currentFarm, farmCount: context.farms.length };
}
