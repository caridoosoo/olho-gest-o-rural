'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { FinanceService } from '@/lib/services/finance.service';
import type {
  FinancialEntry,
  FinancialSummary,
  FinanceCategory,
  FinanceCategoryItem,
  FinancialFilter,
  CreateFinancialEntryDTO,
} from '@/types/finance.types';

export interface ActionResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Loads financial ledger entries.
 */
export async function getFinancialLedgerAction(
  farmId: string,
  filter?: FinancialFilter
): Promise<ActionResponse<FinancialEntry[]>> {
  try {
    const supabase = await createClient();
    const service = new FinanceService(supabase);
    const entries = await service.loadFinancialLedger(farmId, filter);
    return { success: true, data: entries };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Computes financial summary KPIs and monthly flow.
 */
export async function getFinancialSummaryAction(
  farmId: string,
  filter?: FinancialFilter
): Promise<ActionResponse<FinancialSummary>> {
  try {
    const supabase = await createClient();
    const service = new FinanceService(supabase);
    const summary = await service.getFinancialSummary(farmId, filter);
    return { success: true, data: summary };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Loads categories and custom items tree.
 */
export async function getCategoriesAction(
  farmId: string
): Promise<ActionResponse<FinanceCategory[]>> {
  try {
    const supabase = await createClient();
    const service = new FinanceService(supabase);
    const categories = await service.loadCategoriesAndCustomItems(farmId);
    return { success: true, data: categories };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Creates a financial entry (invoice or manual expense/revenue).
 */
export async function createFinancialEntryAction(
  dto: CreateFinancialEntryDTO
): Promise<ActionResponse<FinancialEntry>> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuário não autenticado.');

    const service = new FinanceService(supabase);
    const entry = await service.createFinancialEntry(dto, user.id);

    revalidatePath('/dashboard', 'layout');
    revalidatePath('/dashboard/financeiro');
    revalidatePath('/dashboard/lancar-nf');
    revalidatePath('/dashboard/relatorios');
    revalidatePath('/dashboard/categorias');
    return { success: true, data: entry };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Soft deletes a financial entry.
 */
export async function deleteFinancialEntryAction(
  farmId: string,
  entryId: string
): Promise<ActionResponse<void>> {
  try {
    const supabase = await createClient();
    const service = new FinanceService(supabase);
    await service.deleteFinancialEntry(farmId, entryId);

    revalidatePath('/dashboard/financeiro');
    revalidatePath('/dashboard/relatorios');
    revalidatePath('/dashboard/categorias');
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Saves a custom item to a category for the farm.
 */
export async function saveCustomItemAction(payload: {
  farmId: string;
  categoryId: string;
  name: string;
  defaultUnit?: string;
  notes?: string;
}): Promise<ActionResponse<FinanceCategoryItem>> {
  try {
    const supabase = await createClient();
    const service = new FinanceService(supabase);
    const item = await service.saveCustomItem(payload);

    revalidatePath('/dashboard/itens-manuais');
    revalidatePath('/dashboard/categorias');
    revalidatePath('/dashboard/lancar-nf');
    return { success: true, data: item };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Deletes a custom item.
 */
export async function deleteCustomItemAction(
  farmId: string,
  itemId: string
): Promise<ActionResponse<void>> {
  try {
    const supabase = await createClient();
    const service = new FinanceService(supabase);
    await service.deleteCustomItem(farmId, itemId);

    revalidatePath('/dashboard/itens-manuais');
    revalidatePath('/dashboard/categorias');
    revalidatePath('/dashboard/lancar-nf');
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
