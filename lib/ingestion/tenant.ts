import 'server-only';
import type { IngestionDbClient } from '@/lib/ingestion/db';

export interface ResolvedTenant {
  userId: string;
  organizationId: string;
  farmId: string;
}

export class TenantResolutionError extends Error {
  code: 'UNAUTHENTICATED' | 'FARM_NOT_FOUND' | 'FORBIDDEN';
  constructor(code: TenantResolutionError['code'], message: string) {
    super(message);
    this.code = code;
  }
}

/**
 * Resolve o tenant NO SERVIDOR. Nunca confia em organization_id do cliente:
 * deriva a organização da fazenda e valida membership ativa do usuário.
 */
export async function resolveIngestionTenant(
  supabase: IngestionDbClient,
  farmId: string
): Promise<ResolvedTenant> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new TenantResolutionError('UNAUTHENTICATED', 'Sessão inválida.');

  const { data: farm, error: farmError } = await supabase
    .from('farms')
    .select('id, organization_id')
    .eq('id', farmId)
    .is('deleted_at', null)
    .maybeSingle();

  if (farmError || !farm) throw new TenantResolutionError('FARM_NOT_FOUND', 'Fazenda não encontrada.');

  const { data: membership, error: memberError } = await supabase
    .from('farm_members')
    .select('id')
    .eq('farm_id', farmId)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle();

  if (memberError || !membership) {
    throw new TenantResolutionError('FORBIDDEN', 'Sem acesso a esta fazenda.');
  }

  return { userId: user.id, organizationId: farm.organization_id, farmId: farm.id };
}
