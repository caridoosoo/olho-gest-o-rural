'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { TenantService } from '@/lib/services/tenant.service';
import type { Farm, CreateFarmDTO, UpdateFarmDTO, TenantContext } from '@/types/tenant.types';

export interface ActionResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Resolves current Tenant Context for the session.
 */
export async function getTenantContextAction(preferredFarmId?: string): Promise<ActionResponse<TenantContext>> {
  try {
    const supabase = await createClient();
    const service = new TenantService(supabase);
    const context = await service.getTenantContext(preferredFarmId);
    return { success: true, data: context };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Lists all active farms for the authenticated user.
 */
export async function listFarmsAction(): Promise<ActionResponse<Farm[]>> {
  try {
    const supabase = await createClient();
    const service = new TenantService(supabase);
    const farms = await service.listUserFarms();
    return { success: true, data: farms };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Creates a new farm under an existing organization.
 */
export async function createFarmAction(dto: CreateFarmDTO): Promise<ActionResponse<Farm>> {
  try {
    const supabase = await createClient();
    const service = new TenantService(supabase);
    const farm = await service.createFarm(dto);

    // Set cookie for active farm
    const cookieStore = await cookies();
    cookieStore.set('olho_active_farm_id', farm.id, {
      path: '/',
      httpOnly: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365,
    });

    revalidatePath('/dashboard', 'layout');
    return { success: true, data: farm };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Updates farm registration or GPS metadata.
 */
export async function updateFarmAction(dto: UpdateFarmDTO): Promise<ActionResponse<Farm>> {
  try {
    const supabase = await createClient();
    const service = new TenantService(supabase);
    const farm = await service.updateFarm(dto);

    revalidatePath('/dashboard', 'layout');
    revalidatePath('/dashboard/localizacao');
    return { success: true, data: farm };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Switches the active farm context stored in cookies.
 */
export async function switchFarmAction(farmId: string): Promise<ActionResponse<{ farmId: string }>> {
  try {
    const cookieStore = await cookies();
    cookieStore.set('olho_active_farm_id', farmId, {
      path: '/',
      httpOnly: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365,
    });

    revalidatePath('/dashboard', 'layout');
    return { success: true, data: { farmId } };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
