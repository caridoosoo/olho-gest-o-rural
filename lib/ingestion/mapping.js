/**
 * OLHO Ingestion — mapping mirror (CJS) for the Node test harness.
 * Canonical logic lives in mapping.ts; this file must stay behavior-equivalent.
 * CJS de propósito: ver lib/constants/categories.js.
 */

const KNOWN_FIELDS = [
  'issue_date',
  'document_number',
  'party_name',
  'party_tax_id',
  'description',
  'total_amount',
  'entry_type',
  'quantity',
  'unit',
];

const FIELD_ALIASES = {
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
  party_tax_id: ['cnpj', 'cpf', 'cpf_cnpj', 'documento_fornecedor', 'cnpj_emitente'],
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

const MAPPING_CONFIDENCE_THRESHOLD = 0.55;

function normalizeHeader(header) {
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

function aliasScore(normalizedHeader, alias) {
  const normAlias = alias.toLowerCase();
  if (normalizedHeader === normAlias) return 1;
  if (normalizedHeader.startsWith(normAlias + '_') || normalizedHeader.endsWith('_' + normAlias)) return 0.85;
  if (normalizedHeader.includes(normAlias) && normAlias.length >= 4) return 0.65;
  return 0;
}

function mapHeaders(headers) {
  const mapping = [];
  const reviewQuestions = [];
  for (const header of headers) {
    const normalized = normalizeHeader(header);
    let bestField = null;
    let bestScore = 0;
    let bestAlias = null;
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

function requiredFieldGaps(mapping) {
  const fields = new Set(mapping.map((m) => m.field));
  const gaps = [];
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

module.exports = { KNOWN_FIELDS, MAPPING_CONFIDENCE_THRESHOLD, normalizeHeader, mapHeaders, requiredFieldGaps };
