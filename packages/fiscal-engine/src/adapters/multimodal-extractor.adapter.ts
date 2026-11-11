import { z } from 'zod';
import {
  CATEGORIAS_PADRAO_OLHO,
  CATEGORIA_IDS,
  FormaPagamentoEnum,
  type FormaPagamento,
  type ModalidadeCapturaCampo,
  type NaturezaFinanceira,
  type PerfilProdutivoFazenda,
  sugerirCategoriaPorItemFiscal,
} from '@olho/shared';

export interface CentroOperacionalCandidate {
  id: string;
  nome: string;
  tipo: string;
}

export interface FieldMultimodalInput {
  modalidade: ModalidadeCapturaCampo;
  textoTranscritoOuOcr: string;
  imagemBase64?: string;
  mimeType?: string;
  perfilFazenda?: PerfilProdutivoFazenda;
  centrosDisponiveis?: CentroOperacionalCandidate[];
}

export interface ExtractedFieldCardDraft {
  natureza: NaturezaFinanceira;
  descricao: string;
  itemNomeEstoque: string;
  fornecedorOuParceiro: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  valorTotal: number;
  formaPagamento: FormaPagamento;
  categoriaId: string;
  categoriaNome: string;
  centroOperacionalSugeridoId: string | null;
  geraEntradaEstoque: boolean;
  confianca: 'alta' | 'media' | 'baixa';
  motorExtracao: 'gemini_flash' | 'deterministico_local';
  tituloCurto: string;
  textoExplicativo: string;
}

export interface FieldMultimodalExtractorPort {
  extractFromFieldInput(input: FieldMultimodalInput): Promise<ExtractedFieldCardDraft>;
}

const GeminiRawExtractionSchema = z.object({
  natureza: z.enum(['despesa', 'receita']).default('despesa'),
  descricaoItem: z.string().min(2).max(180),
  fornecedorOuParceiro: z.string().min(2).max(140).default('Fornecedor de Campo'),
  quantidade: z.number().positive(),
  unidade: z.string().min(1).max(20).default('un'),
  valorUnitario: z.number().positive(),
  formaPagamento: FormaPagamentoEnum.default('pix'),
  centroCitado: z.string().max(120).nullable().optional(),
});

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function parseBrNumber(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed.includes(',') && trimmed.includes('.')) {
    return Number(trimmed.replace(/\./g, '').replace(',', '.'));
  }
  if (trimmed.includes(',')) {
    return Number(trimmed.replace(',', '.'));
  }
  return Number(trimmed);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function normalizeUnit(rawUnit: string): string {
  const u = stripAccents(rawUnit).toLowerCase();
  if (/^(saco|sacos|sc|saca|sacas)$/.test(u)) return 'sc';
  if (/^(litro|litros|l|lt|lts)$/.test(u)) return 'L';
  if (/^(diaria|diarias)$/.test(u)) return 'diária';
  if (/^(frasco|frascos|fr|vidro|vidros)$/.test(u)) return 'fr';
  if (/^(bag|bags)$/.test(u)) return 'bag';
  if (/^(cabeca|cabecas|boi|bois|bezerro|bezerros|vaca|vacas)$/.test(u)) return 'cabeça';
  if (/^(kg|quilo|quilos)$/.test(u)) return 'kg';
  if (/^(ton|tonelada|toneladas|t)$/.test(u)) return 't';
  return 'un';
}

function detectFormaPagamento(textNorm: string): FormaPagamento {
  if (/\bpix\b/i.test(textNorm)) return 'pix';
  if (/\bboleto|prazo|duplicata\b/i.test(textNorm)) return 'boleto';
  if (/\bdinheiro|especie\b/i.test(textNorm)) return 'dinheiro';
  if (/\bcartao|credito|debito\b/i.test(textNorm)) return 'cartao';
  if (/\bcheque\b/i.test(textNorm)) return 'cheque';
  if (/\bbarter|troca\b/i.test(textNorm)) return 'barter';
  if (/\bted|transferencia\b/i.test(textNorm)) return 'transferencia';
  return 'pix';
}

function matchBestCentro(
  textoOriginal: string,
  centros: CentroOperacionalCandidate[] = [],
): CentroOperacionalCandidate | null {
  if (centros.length === 0) return null;
  const normText = stripAccents(textoOriginal).toLowerCase();

  let best: { centro: CentroOperacionalCandidate; score: number } | null = null;
  for (const c of centros) {
    const normCentro = stripAccents(c.nome).toLowerCase();
    if (normText.includes(normCentro)) {
      return c;
    }
    const tokens = normCentro.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
    let hits = 0;
    for (const tk of tokens) {
      if (normText.includes(tk)) hits++;
    }
    if (hits >= 2 && (!best || hits > best.score)) {
      best = { centro: c, score: hits };
    }
  }
  return best?.centro ?? null;
}

function extractSupplierOrPartner(texto: string): string {
  const patterns = [
    /\b(?:na|no)\s+([A-ZÀ-Ú0-9][A-Za-zÀ-ú0-9\s&.-]{2,45}?)(?=\s+(?:por|a\s+\d|no\s+pix|no\s+boleto|no\s+dinheiro|para\s+o|pro\s+|p\/|$))/i,
    /\b(?:pro|para\s+o|para\s+a|ao)\s+([A-ZÀ-Ú][A-Za-zÀ-ú0-9\s.-]{2,40}?)(?=\s+(?:no\s+pix|no\s+boleto|hoje|ontem|$))/i,
    /(?:CUPOM\s+FISCAL|RECIBO|NOTA)\s+([A-Z0-9\s]{3,36}?)(?=\s*[-–:|]|\s+\d)/i,
  ];

  for (const rx of patterns) {
    const m = texto.match(rx);
    if (m?.[1]) {
      const candidate = m[1].trim().replace(/[.,;:-]+$/, '');
      if (
        candidate.length >= 2 &&
        !/^(pix|boleto|dinheiro|cartao|lote|pasto|trator|talhao)/i.test(stripAccents(candidate))
      ) {
        return candidate;
      }
    }
  }

  return 'Fornecedor / Parceiro de Campo';
}

function extractCleanItemName(texto: string): string {
  const norm = stripAccents(texto);
  const deMatch = norm.match(
    /\b\d+(?:[.,]\d+)?\s*(?:sacos?|sc|sacas?|litros?|l|lt|diarias?|frascos?|fr|bags?|kg|unidades?|un|cabecas?)\s+(?:de\s+)?([A-Za-z0-9\s/-]{3,45}?)(?=\s+(?:na\s+|no\s+|por\s+|a\s+(?:r\$\s*)?\d|pro\s+|para\s+|x\s*r?\$|-|$))/i,
  );
  if (deMatch?.[1]) {
    const rawSpan = deMatch[1].trim();
    return rawSpan.toUpperCase();
  }

  return texto.trim().slice(0, 80);
}

/**
 * Extrator Determinístico Local de Alta Precisão para Áudio Transcrito, OCR de Recibo e WhatsApp.
 * Opera 100% offline/zero-latência e serve também como fallback seguro do Gemini Flash.
 */
export class DeterministicFieldMultimodalExtractor implements FieldMultimodalExtractorPort {
  async extractFromFieldInput(input: FieldMultimodalInput): Promise<ExtractedFieldCardDraft> {
    const raw = input.textoTranscritoOuOcr.trim();
    const norm = stripAccents(raw);
    const perfil = input.perfilFazenda ?? 'pecuaria';

    const isReceita = /\b(vendi|venda\s+de|recebi\s+venda)\b/i.test(norm);
    const natureza: NaturezaFinanceira = isReceita ? 'receita' : 'despesa';

    // 1. Extrai Quantidade + Unidade (ex.: "20 sacos", "10 diarias", "80 LITROS", "80L")
    let quantidade = 1;
    let unidade = 'un';
    const qtyUnitMatch = norm.match(
      /\b(\d+(?:[.,]\d+)?)\s*(sacos?|sacas?|sc|litros?|lt|lts|l|diarias?|frascos?|fr|bags?|kg|cabecas?|bois?|bezerros?|vacas?|un|unidades?)\b/i,
    );
    if (qtyUnitMatch?.[1] && qtyUnitMatch[2]) {
      const parsedQ = parseBrNumber(qtyUnitMatch[1]);
      if (parsedQ > 0) quantidade = parsedQ;
      unidade = normalizeUnit(qtyUnitMatch[2]);
    }

    // 2. Extrai Valor Unitário e/ou Total
    // Caso OCR Cupom: "80 LITROS ... X R$ 6,15 = R$ 492,00"
    let valorUnitario = 0;
    let valorTotal = 0;

    const ocrMultMatch = norm.match(
      /[xX*]\s*(?:R\$\s*)?(\d+(?:[.,]\d+)?)\s*=\s*(?:R\$\s*)?(\d+(?:[.,]\d+)?)/,
    );
    const unitExplicitMatch = norm.match(
      /\b(?:por|a|de)\s*(?:R\$\s*)?(\d+(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:\.\d{1,2})?)\s*(?:reais\s*)?(?:cada|o\s+saco|o\s+litro|a\s+diaria|por\s+cabeca|unitario)?/i,
    );
    const anyMoneyMatches = [
      ...norm.matchAll(/(?:R\$\s*)(\d+(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:\.\d{1,2})?)/gi),
    ];

    if (ocrMultMatch?.[1] && ocrMultMatch[2]) {
      valorUnitario = parseBrNumber(ocrMultMatch[1]);
      valorTotal = parseBrNumber(ocrMultMatch[2]);
    } else if (unitExplicitMatch?.[1]) {
      const candidateVal = parseBrNumber(unitExplicitMatch[1]);
      const mencionaTotal = /\b(total|ao\s+todo|no\s+total)\b/i.test(norm);
      if (mencionaTotal && quantidade > 1) {
        valorTotal = candidateVal;
        valorUnitario = round2(valorTotal / quantidade);
      } else {
        valorUnitario = candidateVal;
        valorTotal = round2(quantidade * valorUnitario);
      }
    } else if (anyMoneyMatches.length > 0) {
      const firstVal = parseBrNumber(anyMoneyMatches[0]![1]!);
      if (quantidade > 1 && anyMoneyMatches.length === 1) {
        valorTotal = firstVal;
        valorUnitario = round2(valorTotal / quantidade);
      } else {
        valorUnitario = firstVal;
        valorTotal = round2(quantidade * valorUnitario);
      }
    }

    if (valorTotal <= 0) {
      valorUnitario = 100;
      valorTotal = round2(quantidade * valorUnitario);
    }

    const formaPagamento = detectFormaPagamento(norm);
    const fornecedorOuParceiro = extractSupplierOrPartner(raw);
    const itemNomeEstoque = extractCleanItemName(raw);
    const centroMatch = matchBestCentro(raw, input.centrosDisponiveis);

    let categoriaId: string;
    let geraEntradaEstoque = false;
    let confianca: 'alta' | 'media' | 'baixa' = 'alta';

    if (natureza === 'receita') {
      categoriaId = /\b(soja|milho|graos|safra)\b/i.test(norm)
        ? CATEGORIA_IDS.VENDA_GRAOS_SAFRA
        : CATEGORIA_IDS.VENDA_GADO;
    } else {
      const sugestao = sugerirCategoriaPorItemFiscal({
        descricao: `${itemNomeEstoque} ${raw}`,
        perfilFazenda: perfil,
      });
      categoriaId = sugestao.categoriaId;
      geraEntradaEstoque = sugestao.geraEntradaEstoque;
      confianca = sugestao.confianca;
    }

    const catMeta = CATEGORIAS_PADRAO_OLHO.find((c) => c.id === categoriaId);
    const categoriaNome = catMeta?.nomeExibicao ?? 'Despesa Operacional da Fazenda';

    const origemLabel =
      input.modalidade === 'foto_recibo'
        ? 'Foto de Recibo'
        : input.modalidade === 'whatsapp_texto'
          ? 'WhatsApp do Campo'
          : 'Comando de Voz';

    const tituloCurto = `${fornecedorOuParceiro} — ${itemNomeEstoque}`;
    const destinoTxt = centroMatch ? ` → ${centroMatch.nome}` : '';
    const textoExplicativo = `${origemLabel}: ${quantidade} ${unidade} × R$ ${valorUnitario.toFixed(2)} (${formaPagamento.toUpperCase()})${destinoTxt}`;

    return {
      natureza,
      descricao: raw.slice(0, 220),
      itemNomeEstoque,
      fornecedorOuParceiro,
      quantidade,
      unidade,
      valorUnitario,
      valorTotal,
      formaPagamento,
      categoriaId,
      categoriaNome,
      centroOperacionalSugeridoId: centroMatch?.id ?? null,
      geraEntradaEstoque,
      confianca,
      motorExtracao: 'deterministico_local',
      tituloCurto: tituloCurto.slice(0, 120),
      textoExplicativo,
    };
  }
}

/**
 * Adaptador Gemini Flash API (com validação defensiva Zod anti-LLM05 e fallback automático).
 */
export class GeminiFlashMultimodalExtractor implements FieldMultimodalExtractorPort {
  private readonly fallback = new DeterministicFieldMultimodalExtractor();

  constructor(private readonly apiKey: string) {}

  async extractFromFieldInput(input: FieldMultimodalInput): Promise<ExtractedFieldCardDraft> {
    if (!this.apiKey || this.apiKey.trim().length < 12) {
      return this.fallback.extractFromFieldInput(input);
    }

    try {
      const prompt = [
        'Extraia em JSON estrito os dados financeiros rurais abaixo.',
        'Campos: natureza ("despesa"|"receita"), descricaoItem, fornecedorOuParceiro, quantidade (number), unidade, valorUnitario (number), formaPagamento ("pix"|"boleto"|"dinheiro"|"transferencia"|"cartao"), centroCitado (string|null).',
        `Texto/Transcrição: ${input.textoTranscritoOuOcr.slice(0, 1500)}`,
      ].join('\n');

      const parts: Array<Record<string, unknown>> = [{ text: prompt }];
      if (input.imagemBase64 && input.mimeType?.startsWith('image/')) {
        parts.push({
          inlineData: {
            mimeType: input.mimeType,
            data: input.imagemBase64,
          },
        });
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.1,
            },
          }),
          signal: controller.signal,
        },
      ).finally(() => clearTimeout(timer));

      if (!response.ok) {
        return this.fallback.extractFromFieldInput(input);
      }

      const payload = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawJsonText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawJsonText) {
        return this.fallback.extractFromFieldInput(input);
      }

      // Validação estrita OWASP LLM05: output do modelo tratado como entrada não confiável
      const validated = GeminiRawExtractionSchema.parse(JSON.parse(rawJsonText));
      const base = await this.fallback.extractFromFieldInput(input);
      const valorTotal = round2(validated.quantidade * validated.valorUnitario);
      const centroMatch = validated.centroCitado
        ? matchBestCentro(validated.centroCitado, input.centrosDisponiveis)
        : null;

      return {
        ...base,
        natureza: validated.natureza,
        itemNomeEstoque: validated.descricaoItem.toUpperCase(),
        fornecedorOuParceiro: validated.fornecedorOuParceiro,
        quantidade: validated.quantidade,
        unidade: normalizeUnit(validated.unidade),
        valorUnitario: validated.valorUnitario,
        valorTotal,
        formaPagamento: validated.formaPagamento,
        centroOperacionalSugeridoId: centroMatch?.id ?? base.centroOperacionalSugeridoId,
        motorExtracao: 'gemini_flash',
        tituloCurto: `${validated.fornecedorOuParceiro} — ${validated.descricaoItem}`.slice(0, 120),
      };
    } catch {
      return this.fallback.extractFromFieldInput(input);
    }
  }
}

export function createFieldMultimodalExtractor(
  env: Record<string, string | undefined> = process.env,
): FieldMultimodalExtractorPort {
  const geminiKey = env.GEMINI_API_KEY?.trim() ?? '';
  if (geminiKey && !/sua-chave|placeholder/i.test(geminiKey)) {
    return new GeminiFlashMultimodalExtractor(geminiKey);
  }
  return new DeterministicFieldMultimodalExtractor();
}
