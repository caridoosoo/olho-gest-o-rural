'use server';

import { createClient } from '@/lib/supabase/server';
import { OverviewService } from '@/lib/services/overview.service';
import type { FarmOverview, PendingAction, RecentJob } from '@/lib/services/overview.service';
import type { ActionResponse } from '@/app/actions/finance.actions';

async function service(): Promise<OverviewService> {
  const supabase = await createClient();
  return new OverviewService(supabase);
}

/** Agregado do Início para a fazenda ativa. */
export async function getFarmOverviewAction(farmId: string): Promise<ActionResponse<FarmOverview>> {
  try {
    return { success: true, data: await (await service()).getFarmOverview(farmId) };
  } catch (err) {
    return { success: false, error: 'Não foi possível carregar a situação da fazenda.' };
  }
}

/** Documentos recentes (jobs de ingestão) para Movimentações. */
export async function getRecentJobsAction(
  farmId: string,
  limit = 10
): Promise<ActionResponse<RecentJob[]>> {
  try {
    return { success: true, data: await (await service()).getRecentJobs(farmId, limit) };
  } catch (err) {
    return { success: false, error: 'Não foi possível carregar os documentos.' };
  }
}

/** Ações pendentes reais para o centro de atenção. */
export async function getPendingActionsAction(farmId: string): Promise<ActionResponse<PendingAction[]>> {
  try {
    return { success: true, data: await (await service()).getPendingActions(farmId) };
  } catch (err) {
    return { success: false, error: 'Não foi possível carregar as pendências.' };
  }
}
