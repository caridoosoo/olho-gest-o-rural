'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { HerdService } from '@/lib/services/herd.service';
import { TenantService } from '@/lib/services/tenant.service';
import type {
  Animal,
  HerdMetrics,
  HerdFilter,
  CreateAnimalDTO,
  UpdateAnimalDTO,
} from '@/types/herd.types';

export interface ActionResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Fetches all animals in herd for the farm.
 */
export async function getHerdAction(
  farmId: string,
  filter?: HerdFilter
): Promise<ActionResponse<Animal[]>> {
  try {
    const supabase = await createClient();
    const service = new HerdService(supabase);
    const animals = await service.loadHerd(farmId, filter);
    return { success: true, data: animals };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Computes herd zootechnical metrics and stocking rate (UA/ha).
 */
export async function getHerdMetricsAction(
  farmId: string
): Promise<ActionResponse<HerdMetrics>> {
  try {
    const supabase = await createClient();
    const herdService = new HerdService(supabase);
    const tenantService = new TenantService(supabase);

    const [animals, farm] = await Promise.all([
      herdService.loadHerd(farmId),
      tenantService.getFarmById(farmId),
    ]);

    const metrics = herdService.calculateHerdMetrics(
      animals,
      farm?.pasture_hectares ?? farm?.area_hectares
    );

    return { success: true, data: metrics };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Saves (creates or updates) an animal record.
 */
export async function saveAnimalAction(
  dto: CreateAnimalDTO | UpdateAnimalDTO
): Promise<ActionResponse<Animal>> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuário não autenticado.');

    const service = new HerdService(supabase);
    const animal = await service.saveAnimal(dto, user.id);

    revalidatePath('/dashboard/rebanho');
    revalidatePath('/dashboard');
    return { success: true, data: animal };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Soft deletes an animal.
 */
export async function deleteAnimalAction(
  farmId: string,
  animalId: string
): Promise<ActionResponse<void>> {
  try {
    const supabase = await createClient();
    const service = new HerdService(supabase);
    await service.deleteAnimal(farmId, animalId);

    revalidatePath('/dashboard/rebanho');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
