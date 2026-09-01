/**
 * OLHO Gestão Rural — Statutory Documents & Compliance Domain Types
 */

export type DocumentType =
  | 'CCIR — Certificado de Cadastro de Imóvel Rural'
  | 'ITR — Imposto Territorial Rural'
  | 'SNCR — Sistema Nacional de Cadastro Rural'
  | 'GTA — Guia de Trânsito Animal'
  | 'CAR — Cadastro Ambiental Rural'
  | 'ART — Anotação de Responsabilidade Técnica'
  | 'Licença Ambiental'
  | 'Contrato de Parceria'
  | 'Matrícula do Imóvel'
  | 'Outro';

export type DocumentStatus = 'valid' | 'expiring_soon' | 'expired' | 'no_expiration';

export interface DocumentRecord {
  id: string;
  farm_id: string;
  document_type: string;
  document_number: string | null;
  issued_on: string | null;
  expires_on: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  // Computed helpers
  status?: DocumentStatus;
  daysUntilExpiration?: number | null;
}

export interface ExpirationBadge {
  label: string;
  variant: 'success' | 'warning' | 'danger' | 'neutral';
  daysRemaining: number | null;
}

export interface DocumentFilter {
  documentType?: string;
  status?: DocumentStatus | 'all';
  searchTerm?: string;
}

export interface CreateDocumentDTO {
  farm_id: string;
  document_type: string;
  document_number?: string | null;
  issued_on?: string | null;
  expires_on?: string | null;
  notes?: string | null;
}

export interface UpdateDocumentDTO extends Partial<CreateDocumentDTO> {
  id: string;
}
