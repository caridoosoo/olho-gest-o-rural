/**
 * OLHO — Unified Ingestion Core: contrato interno fortemente tipado.
 * Milestone 1. Todas as fontes (XML, Excel, CSV, e-mail/n8n) terminam neste modelo.
 */

export type IngestionSource =
  | 'manual_xml'
  | 'manual_excel'
  | 'manual_csv'
  | 'email'
  | 'n8n';

export type IngestionStatus =
  | 'received'
  | 'processing'
  | 'completed'
  | 'review_required'
  | 'failed'
  | 'duplicate';

export type IngestionFileKind = 'xml' | 'xlsx' | 'csv';

export interface IngestionEnvelope {
  organizationId: string;
  farmId: string;
  source: IngestionSource;
  /** Identificador da origem (ex. message-id do e-mail, execução n8n, upload id). */
  sourceIdentifier: string;
  originalFilename: string | null;
  contentType: string | null;
  /** SHA-256 hex do conteúdo bruto. */
  checksum: string;
  /** Tamanho em bytes do conteúdo bruto. */
  sizeBytes: number;
  receivedAt: string;
  initiatedBy: string | null;
}

export interface IngestionCounters {
  recordsDetected: number;
  recordsImported: number;
  recordsRejected: number;
}

export interface IngestionErrorInfo {
  code: string;
  message: string;
  /** Detalhe sanitizado — nunca incluir secrets, tokens ou PII além do necessário. */
  details?: Record<string, string | number | boolean | null>;
}

export interface NormalizedIngestionRecord {
  /** Linha de origem (1-based) ou índice do item no XML. */
  sourceRow: number;
  issueDate: string | null;
  documentNumber: string | null;
  partyName: string | null;
  partyTaxId: string | null;
  description: string | null;
  totalAmount: number | null;
  entryType: 'expense' | 'revenue' | null;
  /** Categoria sugerida pelo motor de keywords (id do catálogo). */
  suggestedCategoryId: string | null;
  quantity: number | null;
  unit: string | null;
  raw: Record<string, string | null>;
}

export interface ColumnMapping {
  /** Nome normalizado do campo de destino (ex. issue_date, party_name). */
  field: string;
  /** Cabeçalho original da planilha. */
  header: string;
  /** 0..1 — abaixo do limiar gera review_required. */
  confidence: number;
  /** Alias que produziu o match. */
  matchedAlias: string | null;
}

export interface ReviewQuestion {
  code: 'UNKNOWN_COLUMN' | 'LOW_CONFIDENCE' | 'AMBIGUOUS_VALUE' | 'MISSING_REQUIRED';
  header: string | null;
  message: string;
  candidates?: string[];
}

export interface IngestionResult {
  status: IngestionStatus;
  envelope: IngestionEnvelope;
  counters: IngestionCounters;
  records: NormalizedIngestionRecord[];
  mapping: ColumnMapping[];
  reviewQuestions: ReviewQuestion[];
  errors: IngestionErrorInfo[];
  processedAt: string;
  /** true quando o conteúdo já havia sido processado (idempotência). */
  duplicateOfJobId: string | null;
}

export interface ImportJobRow {
  id: string;
  organization_id: string;
  farm_id: string;
  source: IngestionSource;
  source_identifier: string;
  original_filename: string | null;
  content_type: string | null;
  checksum: string;
  status: IngestionStatus;
  records_detected: number;
  records_imported: number;
  records_rejected: number;
  error_info: IngestionErrorInfo[] | null;
  mapping_info: ColumnMapping[] | null;
  review_questions: ReviewQuestion[] | null;
  initiated_by: string | null;
  duplicate_of_job_id: string | null;
  source_metadata: Record<string, string | number | boolean | null> | null;
  received_at: string;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}
