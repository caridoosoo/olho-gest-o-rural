/**
 * OLHO Gestão Rural — Compliance & Statutory Documents Domain Service
 * Expiration badge engine, statutory records CRUD (CAR, ITR, CCIR, GTA, etc.), and soft delete.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import type {
  DocumentRecord,
  DocumentStatus,
  ExpirationBadge,
  DocumentFilter,
  CreateDocumentDTO,
  UpdateDocumentDTO,
} from '@/types/documents.types';

export class DocumentsService {
  private client: SupabaseClient<Database>;

  constructor(client: SupabaseClient<Database>) {
    this.client = client;
  }

  /**
   * Evaluates expiration date against current reference date to produce standard badge.
   */
  calculateStatusBadge(
    expiresOn: string | null,
    referenceDate: Date = new Date()
  ): ExpirationBadge & { status: DocumentStatus } {
    if (!expiresOn) {
      return {
        status: 'no_expiration',
        label: 'Sem validade',
        variant: 'neutral',
        daysRemaining: null,
      };
    }

    const venc = new Date(expiresOn + 'T00:00:00');
    if (isNaN(venc.getTime())) {
      return {
        status: 'no_expiration',
        label: 'Sem validade',
        variant: 'neutral',
        daysRemaining: null,
      };
    }

    const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
    const diffMs = venc.getTime() - ref.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      const daysAgo = Math.abs(diffDays);
      return {
        status: 'expired',
        label: daysAgo === 1 ? 'Vencido ontem' : `Vencido há ${daysAgo} dias`,
        variant: 'danger',
        daysRemaining: diffDays,
      };
    }

    if (diffDays === 0) {
      return {
        status: 'expiring_soon',
        label: 'Vence hoje',
        variant: 'warning',
        daysRemaining: 0,
      };
    }

    if (diffDays <= 30) {
      return {
        status: 'expiring_soon',
        label: `Vence em ${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`,
        variant: 'warning',
        daysRemaining: diffDays,
      };
    }

    return {
      status: 'valid',
      label: `Válido (${diffDays} dias)`,
      variant: 'success',
      daysRemaining: diffDays,
    };
  }

  /**
   * Loads all compliance and statutory documents for a farm.
   */
  async loadDocuments(farmId: string, filter: DocumentFilter = {}): Promise<DocumentRecord[]> {
    let query = this.client
      .from('documents')
      .select('*')
      .eq('farm_id', farmId)
      .is('deleted_at', null)
      .order('expires_on', { ascending: true, nullsFirst: false });

    if (filter.documentType && filter.documentType.trim()) {
      query = query.eq('document_type', filter.documentType.trim());
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Falha ao carregar documentos: ${error.message}`);
    }

    const now = new Date();
    let records: DocumentRecord[] = (data || []).map((row) => {
      const badge = this.calculateStatusBadge(row.expires_on, now);
      return {
        id: row.id,
        farm_id: row.farm_id,
        document_type: row.document_type,
        document_number: row.document_number,
        issued_on: row.issued_on,
        expires_on: row.expires_on,
        notes: row.notes,
        created_by: row.created_by,
        created_at: row.created_at,
        updated_at: row.updated_at,
        deleted_at: row.deleted_at,
        status: badge.status,
        daysUntilExpiration: badge.daysRemaining,
      };
    });

    if (filter.status && filter.status !== 'all') {
      records = records.filter((r) => r.status === filter.status);
    }

    if (filter.searchTerm) {
      const term = filter.searchTerm.toLowerCase();
      records = records.filter(
        (r) =>
          r.document_type.toLowerCase().includes(term) ||
          (r.document_number && r.document_number.toLowerCase().includes(term)) ||
          (r.notes && r.notes.toLowerCase().includes(term))
      );
    }

    return records;
  }

  /**
   * Creates or updates a statutory compliance document.
   */
  async saveDocument(
    dto: CreateDocumentDTO | UpdateDocumentDTO,
    userId: string
  ): Promise<DocumentRecord> {
    if (!dto.farm_id || !dto.document_type.trim()) {
      throw new Error('Fazenda e tipo do documento são obrigatórios.');
    }

    const isUpdate = 'id' in dto && Boolean(dto.id);

    const payload: Database['public']['Tables']['documents']['Insert'] = {
      farm_id: dto.farm_id,
      document_type: dto.document_type.trim(),
      document_number: dto.document_number?.trim() || null,
      issued_on: dto.issued_on || null,
      expires_on: dto.expires_on || null,
      notes: dto.notes?.trim() || null,
      created_by: userId,
      updated_at: new Date().toISOString(),
    };

    if (isUpdate) {
      const updateDto = dto as UpdateDocumentDTO;
      const { data, error } = await this.client
        .from('documents')
        .update(payload)
        .eq('id', updateDto.id)
        .eq('farm_id', dto.farm_id)
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(`Falha ao atualizar documento: ${error?.message || 'Erro desconhecido'}`);
      }

      const badge = this.calculateStatusBadge(data.expires_on);
      return {
        id: data.id,
        farm_id: data.farm_id,
        document_type: data.document_type,
        document_number: data.document_number,
        issued_on: data.issued_on,
        expires_on: data.expires_on,
        notes: data.notes,
        created_by: data.created_by,
        created_at: data.created_at,
        updated_at: data.updated_at,
        deleted_at: data.deleted_at,
        status: badge.status,
        daysUntilExpiration: badge.daysRemaining,
      };
    } else {
      const { data, error } = await this.client
        .from('documents')
        .insert(payload)
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(`Falha ao cadastrar documento: ${error?.message || 'Erro desconhecido'}`);
      }

      const badge = this.calculateStatusBadge(data.expires_on);
      return {
        id: data.id,
        farm_id: data.farm_id,
        document_type: data.document_type,
        document_number: data.document_number,
        issued_on: data.issued_on,
        expires_on: data.expires_on,
        notes: data.notes,
        created_by: data.created_by,
        created_at: data.created_at,
        updated_at: data.updated_at,
        deleted_at: data.deleted_at,
        status: badge.status,
        daysUntilExpiration: badge.daysRemaining,
      };
    }
  }

  /**
   * Soft-deletes a document record.
   */
  async deleteDocument(farmId: string, documentId: string): Promise<void> {
    const { error } = await this.client
      .from('documents')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', documentId)
      .eq('farm_id', farmId);

    if (error) {
      throw new Error(`Falha ao remover documento: ${error.message}`);
    }
  }
}
