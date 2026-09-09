import 'server-only';
import type {
  IngestionEnvelope,
  IngestionErrorInfo,
  IngestionResult,
  IngestionSource,
  IngestionStatus,
  NormalizedIngestionRecord,
} from '@/types/ingestion.types';
import { sha256HexBytes } from '@/lib/ingestion/checksum';
import { parseCsvBytes } from '@/lib/ingestion/csv';
import { parseExcelBytes } from '@/lib/ingestion/excel';
import { mapHeaders, requiredFieldGaps } from '@/lib/ingestion/mapping';
import {
  INGESTION_ALLOWED_EXTENSIONS,
  INGESTION_MAX_BYTES,
  extensionOf,
  normalizeTabularRows,
  sanitizeError,
  sanitizeFilename,
  sniffMismatch,
} from '@/lib/ingestion/normalize';
import { parseNFeXmlServerSide, toNormalizedRecords } from '@/lib/ingestion/xml-adapter';
import { sugerirCategoriaPorTexto } from '@/lib/constants/categories';

export interface ProcessInput {
  bytes: Uint8Array;
  filename: string;
  claimedMime: string | null;
  organizationId: string;
  farmId: string;
  source: IngestionSource;
  sourceIdentifier: string;
  initiatedBy: string | null;
  /** Resultado da checagem otimista de duplicidade (a UNIQUE do banco é a autoridade final). */
  checksumSeenInScope: boolean;
  duplicateOfJobId?: string | null;
}

function classify(records: NormalizedIngestionRecord[]): void {
  for (const r of records) {
    const text = [r.description, r.partyName, ...Object.values(r.raw ?? {})]
      .filter((v): v is string => typeof v === 'string')
      .join(' ');
    r.suggestedCategoryId = sugerirCategoriaPorTexto(text);
  }
}

function error(code: string, message: string): IngestionErrorInfo {
  return sanitizeError(code, message);
}

export async function processIngestion(input: ProcessInput): Promise<IngestionResult> {
  const receivedAt = new Date().toISOString();
  const fail = (
    status: IngestionStatus,
    errors: IngestionErrorInfo[],
    partial?: Partial<IngestionResult>
  ): IngestionResult => ({
    status,
    envelope: {
      organizationId: input.organizationId,
      farmId: input.farmId,
      source: input.source,
      sourceIdentifier: input.sourceIdentifier,
      originalFilename: input.filename,
      contentType: input.claimedMime,
      checksum: safeChecksum,
      sizeBytes: input.bytes.byteLength,
      receivedAt,
      initiatedBy: input.initiatedBy,
    },
    counters: { recordsDetected: 0, recordsImported: 0, recordsRejected: 0 },
    records: [],
    mapping: [],
    reviewQuestions: [],
    errors,
    processedAt: new Date().toISOString(),
    duplicateOfJobId: input.duplicateOfJobId ?? null,
    ...partial,
  });

  // 1. Envelope validation (tamanho, nome, extensão).
  if (input.bytes.byteLength === 0) return fail('failed', [error('FILE_EMPTY', 'Arquivo vazio.')]);
  if (input.bytes.byteLength > INGESTION_MAX_BYTES) {
    return fail('failed', [error('FILE_TOO_LARGE', 'Arquivo excede o limite de 10MB.')]);
  }
  const sane = sanitizeFilename(input.filename);
  if (!sane.ok) return fail('failed', [error(sane.error, 'Nome de arquivo inválido.')]);
  const ext = extensionOf(sane.name);
  if (!ext || !(INGESTION_ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
    return fail('failed', [error('EXTENSION_NOT_SUPPORTED', 'Extensão não suportada. Use .xml, .xlsx ou .csv.')]);
  }

  // 2. Checksum canônico + sniff anti-fraude.
  const safeChecksum = sha256HexBytes(input.bytes);
  if (sniffMismatch(ext, input.bytes, input.claimedMime)) {
    return fail('failed', [error('CONTENT_TYPE_MISMATCH', 'Conteúdo incompatível com a extensão.')]);
  }

  // 3. Idempotência otimista (a UNIQUE do import_jobs decide sob concorrência).
  if (input.checksumSeenInScope) {
    return fail('duplicate', [], {
      counters: { recordsDetected: 0, recordsImported: 0, recordsRejected: 0 },
    });
  }

  // 4. Parse por fonte — todos convergem para NormalizedIngestionRecord.
  try {
    if (ext === 'xml') {
      const text = new TextDecoder('utf-8', { fatal: false }).decode(input.bytes);
      const parsed = parseNFeXmlServerSide(text);
      const records = toNormalizedRecords(parsed);
      classify(records);
      const detected = records.length;
      const imported = records.filter((r) => r.totalAmount !== null && r.totalAmount > 0).length;
      return {
        status: 'completed',
        envelope: {
          organizationId: input.organizationId,
          farmId: input.farmId,
          source: input.source,
          sourceIdentifier: input.sourceIdentifier,
          originalFilename: sane.name,
          contentType: input.claimedMime,
          checksum: safeChecksum,
          sizeBytes: input.bytes.byteLength,
          receivedAt,
          initiatedBy: input.initiatedBy,
        },
        counters: { recordsDetected: detected, recordsImported: imported, recordsRejected: detected - imported },
        records,
        mapping: [],
        reviewQuestions: [],
        errors: [],
        processedAt: new Date().toISOString(),
        duplicateOfJobId: null,
      };
    }

    // Tabular: CSV ou Excel.
    const tabular =
      ext === 'csv'
        ? parseCsvBytes(input.bytes)
        : await (async () => {
            const excel = await parseExcelBytes(input.bytes, sane.name);
            const sheet = excel.sheets.find((s) => s.sheetName === excel.usedSheet) ?? excel.sheets[0];
            return { headers: sheet.headers, rows: sheet.rows };
          })();

    const { mapping, reviewQuestions } = mapHeaders(tabular.headers);
    const gaps = requiredFieldGaps(mapping);
    const { records, rejected } = normalizeTabularRows(tabular.rows, mapping);
    classify(records);

    const detected = tabular.rows.length;
    const status: IngestionStatus =
      reviewQuestions.length > 0 || gaps.length > 0 ? 'review_required' : 'completed';

    return {
      status,
      envelope: {
        organizationId: input.organizationId,
        farmId: input.farmId,
        source: input.source,
        sourceIdentifier: input.sourceIdentifier,
        originalFilename: sane.name,
        contentType: input.claimedMime,
        checksum: safeChecksum,
        sizeBytes: input.bytes.byteLength,
        receivedAt,
        initiatedBy: input.initiatedBy,
      },
      counters: { recordsDetected: detected, recordsImported: records.length, recordsRejected: rejected },
      records,
      mapping,
      reviewQuestions: [...reviewQuestions, ...gaps],
      errors: [],
      processedAt: new Date().toISOString(),
      duplicateOfJobId: null,
    };
  } catch (e) {
    const code =
      e instanceof Error
        ? e.message
        : 'PARSE_FAILED';
    const friendly: Record<string, string> = {
      XML_XXE_BLOCKED: 'XML bloqueado por risco XXE/entidade externa.',
      XML_NOT_NFE: 'XML não reconhecido como NF-e válida.',
      XML_EMPTY: 'XML vazio.',
      CSV_EMPTY: 'CSV vazio.',
      CSV_NO_DATA_ROWS: 'CSV sem linhas de dados.',
      CSV_MISSING_HEADER: 'CSV sem cabeçalho.',
      CSV_TOO_MANY_ROWS: 'CSV excede o limite de linhas.',
      CSV_TOO_MANY_COLUMNS: 'CSV excede o limite de colunas.',
      FILE_TOO_LARGE: 'Arquivo excede o limite permitido.',
      EXCEL_BAD_SIGNATURE: 'Arquivo .xlsx inválido.',
      XLS_NOT_SUPPORTED: 'Formato .xls não suportado. Converta para .xlsx.',
      EXCEL_NO_SHEETS: 'Workbook sem abas.',
      EXCEL_TOO_MANY_SHEETS: 'Workbook excede o limite de abas.',
      EXCEL_TOO_MANY_ROWS: 'Planilha excede o limite de linhas.',
      EXCEL_TOO_MANY_COLUMNS: 'Planilha excede o limite de colunas.',
      EXCEL_NO_DATA_SHEETS: 'Nenhuma aba com dados.',
      EXCEL_PARSER_UNAVAILABLE: 'Parser Excel indisponível (dependência xlsx não instalada).',
    };
    return fail('failed', [error(code, friendly[code] ?? 'Falha ao processar arquivo.')]);
  }
}
