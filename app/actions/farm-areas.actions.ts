'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { FarmAreasService } from '@/lib/services/farm-areas.service';
import type { FarmArea, SaveFarmAreaDTO } from '@/types/farm-area.types';
import type { ActionResponse } from '@/app/actions/tenant.actions';

export async function getFarmAreasAction(farmId: string): Promise<ActionResponse<FarmArea[]>> {
  try {
    const areas = await new FarmAreasService(await createClient()).loadAreas(farmId);
    return { success: true, data: areas };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function saveFarmAreaAction(dto: SaveFarmAreaDTO): Promise<ActionResponse<FarmArea>> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'Usuário não autenticado.' };
    const area = await new FarmAreasService(supabase).saveArea(dto, user.id);
    revalidatePath('/dashboard/smart-map');
    revalidatePath('/dashboard');
    return { success: true, data: area };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function deleteFarmAreaAction(farmId: string, areaId: string): Promise<ActionResponse<null>> {
  try {
    await new FarmAreasService(await createClient()).deleteArea(farmId, areaId);
    revalidatePath('/dashboard/smart-map');
    revalidatePath('/dashboard');
    return { success: true, data: null };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
