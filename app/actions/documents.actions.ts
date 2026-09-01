'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { DocumentsService } from '@/lib/services/documents.service';
import type {
  DocumentRecord,
  DocumentFilter,
  CreateDocumentDTO,
  UpdateDocumentDTO,
} from '@/types/documents.types';

export interface ActionResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Loads compliance and statutory documents for a farm.
 */
export async function getDocumentsAction(
  farmId: string,
  filter?: DocumentFilter
): Promise<ActionResponse<DocumentRecord[]>> {
  try {
    const supabase = await createClient();
    const service = new DocumentsService(supabase);
    const documents = await service.loadDocuments(farmId, filter);
    return { success: true, data: documents };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Creates or updates a statutory compliance document.
 */
export async function saveDocumentAction(
  dto: CreateDocumentDTO | UpdateDocumentDTO
): Promise<ActionResponse<DocumentRecord>> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuário não autenticado.');

    const service = new DocumentsService(supabase);
    const document = await service.saveDocument(dto, user.id);

    revalidatePath('/dashboard/documentos');
    revalidatePath('/dashboard');
    return { success: true, data: document };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Soft deletes a compliance document.
 */
export async function deleteDocumentAction(
  farmId: string,
  documentId: string
): Promise<ActionResponse<void>> {
  try {
    const supabase = await createClient();
    const service = new DocumentsService(supabase);
    await service.deleteDocument(farmId, documentId);

    revalidatePath('/dashboard/documentos');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
