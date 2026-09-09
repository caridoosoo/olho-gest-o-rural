import 'server-only';
import type { ColumnMapping, ReviewQuestion } from '@/types/ingestion.types';

/** Campos de destino conhecidos do registro normalizado. */
export const KNOWN_FIELDS = [
  'issue_date',
  'document_number',
  'party_name',
  'party_tax_id',
  'description',
  'total_amount',
  'entry_type',
  'quantity',
  'unit',
] as const;

export type KnownField = (typeof KNOWN_FIELDS)[number];

/**
 * Aliases controlados (pt-BR, sem acento, minúsculos).
 * Somente matches desta lista geram mapeamento — nunca inventar.
 */
const FIELD_ALIASES: Record<KnownField, string[]> = {
  issue_date: [
    'data', 'dt', 'emissao', 'emissao_nf', 'data_emissao', 'data emissao',
    'vencimento', 'competencia', 'dia', 'lancamento',
  ],
  document_number: [
    'numero', 'nf', 'nfe', 'nota', 'nota_fiscal', 'num_nota', 'documento',
    'n_nf', 'nnf', 'chave', 'danfe',
  ],
  party_name: [
    'fornecedor', 'fornec', 'empresa', 'emitente', 'cliente', 'razao',
    'razao_social', 'nome', 'favorecido', 'contraparte', 'loja',
  ],
  party_tax_id: [
    'cnpj', 'cpf', 'cpf_cnpj', 'documento_fornecedor', 'cnpj_emitente',
  ],
  description: [
    'descricao', 'historico', 'detalhe', 'produto', 'servico', 'item',
    'observacao', 'referente',
  ],
  total_amount: [
    'valor', 'total', 'vlr', 'preco', 'montante', 'valor_total',
    'v_nf', 'vnf', 'quantia',
  ],
  entry_type: ['tipo', 'operacao', 'receita_despesa', 'entrada_saida', 'dc'],
  quantity: ['quantidade', 'qtd', 'qde', 'volume', 'qcom'],
  unit: ['unidade', 'un', 'medida', 'vuncom'],
};

export const MAPPING_CONFIDENCE_THRESHOLD = 0.55;

export function normalizeHeader(header: string): string {
  return header
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[.\-]/g, ' ')
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/^_+|_+$/g, '');
}

function aliasScore(normalizedHeader: string, alias: string): number {
  const normAlias = alias.toLowerCase();
  if (normalizedHeader === normAlias) return 1;
  if (normalizedHeader.startsWith(normAlias + '_') || normalizedHeader.endsWith('_' + normAlias)) return 0.85;
  if (normalizedHeader.includes(normAlias) && normAlias.length >= 4) return 0.65;
  return 0;
}

export interface MappingResult {
  mapping: ColumnMapping[];
  reviewQuestions: ReviewQuestion[];
}

/**
 * Mapeia cabeçalhos detectados para campos conhecidos.
 * Colunas sem match confiável geram UNKNOWN_COLUMN (review_required, nunca inventar).
 */
export function mapHeaders(headers: string[]): MappingResult {
  const mapping: ColumnMapping[] = [];
  const reviewQuestions: ReviewQuestion[] = [];

  for (const header of headers) {
    const normalized = normalizeHeader(header);
    let bestField: KnownField | null = null;
    let bestScore = 0;
    let bestAlias: string | null = null;

    for (const field of KNOWN_FIELDS) {
      for (const alias of FIELD_ALIASES[field]) {
        const s = aliasScore(normalized, alias);
        if (s > bestScore) {
          bestScore = s;
          bestField = field;
          bestAlias = alias;
        }
      }
    }

    if (bestField !== null && bestScore >= MAPPING_CONFIDENCE_THRESHOLD) {
      mapping.push({ field: bestField, header, confidence: bestScore, matchedAlias: bestAlias });
    } else {
      reviewQuestions.push({
        code: 'UNKNOWN_COLUMN',
        header,
        message: `Coluna "${header}" não reconhecida com segurança.`,
        candidates: [...KNOWN_FIELDS],
      });
    }
  }

  return { mapping, reviewQuestions };
}

/** Campos obrigatórios para um registro financeiro válido. */
export function requiredFieldGaps(mapping: ColumnMapping[]): ReviewQuestion[] {
  const fields = new Set(mapping.map((m) => m.field));
  const gaps: ReviewQuestion[] = [];
  if (!fields.has('total_amount')) {
    gaps.push({
      code: 'MISSING_REQUIRED',
      header: null,
      message: 'Nenhuma coluna de valor (total_amount) identificada.',
      candidates: ['total_amount'],
    });
  }
  return gaps;
}
