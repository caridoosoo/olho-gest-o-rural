import { createHash } from 'node:crypto';
import {
  CATEGORIAS_PADRAO_OLHO,
  type PerfilProdutivoFazenda,
  sugerirCategoriaPorItemFiscal,
} from '@olho/shared';

export interface ParsedNfeItem {
  numeroItem: number;
  codigoProdutoFornecedor: string | null;
  eanGtin: string | null;
  descricaoOriginal: string;
  ncm: string | null;
  cfop: string | null;
  unidadeComercial: string;
  quantidadeComercial: number;
  valorUnitario: number;
  valorTotal: number;
  categoriaSugeridaId: string;
  geraEntradaEstoque: boolean;
  confiancaClassificacao: 'alta' | 'media' | 'baixa';
}

export interface ParsedNfeDuplicata {
  numeroParcela: number;
  identificadorDuplicata: string;
  dataVencimento: string;
  valorParcela: number;
}

export interface ParsedNfeDocument {
  modelo: string;
  chaveAcesso: string;
  hashArquivoSha256: string;
  numeroNota: number;
  serie: number;
  dataEmissao: string;
  naturezaOperacao: string;
  cfopPrincipal: string | null;
  protocoloAutorizacao: string | null;
  emitente: {
    tipoDocumento: 'CPF' | 'CNPJ';
    documento: string;
    nomeRazaoSocial: string;
    nomeFantasia: string | null;
    inscricaoEstadual: string | null;
    uf: string | null;
    municipio: string | null;
  };
  destinatario: {
    tipoDocumento: 'CPF' | 'CNPJ' | 'SEM_DOC';
    documento: string | null;
    nomeRazaoSocial: string | null;
    inscricaoEstadual: string | null;
    uf: string | null;
  };
  valores: {
    valorProdutos: number;
    valorFrete: number;
    valorSeguro: number;
    valorDesconto: number;
    valorFunruralRetido: number;
    valorTotal: number;
  };
  itens: ParsedNfeItem[];
  duplicatas: ParsedNfeDuplicata[];
  categoriaPrincipalSugeridaId: string;
  resumoAmigavel: {
    tituloCurto: string;
    textoExplicativo: string;
    categoriaPrincipalNome: string;
    quantidadeParcelas: number;
    primeiroVencimento: string;
  };
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .trim();
}

function extractFirstTag(xmlBlock: string, tagName: string): string | null {
  const regex = new RegExp(`<(?:[\\w-]+:)?${tagName}[^>]*>([\\s\\S]*?)<\\/(?:[\\w-]+:)?${tagName}>`, 'i');
  const match = xmlBlock.match(regex);
  return match?.[1] !== undefined ? decodeXmlEntities(match[1]) : null;
}

function extractAllBlocks(xml: string, tagName: string): Array<{ attrs: string; inner: string }> {
  const regex = new RegExp(
    `<(?:[\\w-]+:)?${tagName}(\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[\\w-]+:)?${tagName}>`,
    'gi',
  );
  const results: Array<{ attrs: string; inner: string }> = [];
  for (const match of xml.matchAll(regex)) {
    results.push({ attrs: match[1] ?? '', inner: match[2] ?? '' });
  }
  return results;
}

function toNumber(val: string | null, fallback = 0): number {
  if (!val) return fallback;
  const parsed = Number(val.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeIsoDate(raw: string | null): string {
  if (!raw) return new Date().toISOString().slice(0, 10);
  const match = raw.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match?.[1] ?? new Date().toISOString().slice(0, 10);
}

export const MAX_NFE_XML_BYTES = 2 * 1024 * 1024; // 2 MB (NF-e real típica: 8 KB a 150 KB)

export class XmlSecurityError extends Error {
  public readonly code = 'XML_SECURITY_VIOLATION';
  constructor(message: string) {
    super(message);
    this.name = 'XmlSecurityError';
  }
}

/**
 * Defesa em profundidade contra XXE (XML External Entity), SSRF via DTD e
 * Billion Laughs (expansão exponencial de entidades) antes de qualquer parse.
 */
export function assertSafeFiscalXml(xmlRaw: string): void {
  const byteLen = Buffer.byteLength(xmlRaw, 'utf8');
  if (byteLen === 0) {
    throw new XmlSecurityError('Arquivo XML vazio.');
  }
  if (byteLen > MAX_NFE_XML_BYTES) {
    throw new XmlSecurityError(
      `XML excede o limite máximo permitido de ${MAX_NFE_XML_BYTES} bytes.`,
    );
  }
  if (/<!DOCTYPE\b|<!ENTITY\b/i.test(xmlRaw)) {
    throw new XmlSecurityError(
      'Declarações DTD/DOCTYPE ou ENTITY são proibidas em documentos fiscais (proteção anti-XXE/DoS).',
    );
  }
}

/**
 * Faz o parse determinístico de XMLs NF-e / NFP-e (layout 4.00 SEFAZ),
 * extraindo a chave de 44 dígitos, itens com classificação automática de categoria
 * e Estoque "Sombra", duplicatas <dup> e resumo em linguagem simples "Pé no Barro".
 */
export function parseNfeXml(
  xmlRaw: string,
  options?: { perfilFazenda?: PerfilProdutivoFazenda },
): ParsedNfeDocument {
  assertSafeFiscalXml(xmlRaw);
  const xml = xmlRaw.trim();
  if (!xml.includes('infNFe')) {
    throw new Error('XML inválido: bloco <infNFe> não encontrado no documento fiscal.');
  }

  const hashArquivoSha256 = createHash('sha256').update(xml, 'utf8').digest('hex');
  const perfilFazenda = options?.perfilFazenda ?? 'pecuaria';

  // 1. Extração da chave de acesso de 44 dígitos (<chNFe> do protocolo ou atributo Id="NFe..." de <infNFe>)
  const chNfeTag = extractFirstTag(xml, 'chNFe');
  const infNfeIdMatch = xml.match(/<(?:\w+:)?infNFe[^>]*\bId=["']NFe(\d{44})["']/i);
  const chaveAcesso = (chNfeTag ?? infNfeIdMatch?.[1] ?? '').replace(/\D/g, '');
  if (chaveAcesso.length !== 44) {
    throw new Error(
      `Não foi possível extrair uma chave de acesso válida de 44 dígitos (encontrado: "${chaveAcesso}").`,
    );
  }

  const ideBlock = extractFirstTag(xml, 'ide') ?? '';
  const emitBlock = extractFirstTag(xml, 'emit') ?? '';
  const destBlock = extractFirstTag(xml, 'dest') ?? '';
  const icmsTotBlock = extractFirstTag(xml, 'ICMSTot') ?? '';
  const cobrBlock = extractFirstTag(xml, 'cobr') ?? '';
  const infAdicBlock = extractFirstTag(xml, 'infAdic') ?? '';
  const protBlock = extractFirstTag(xml, 'infProt') ?? '';

  const modelo = extractFirstTag(ideBlock, 'mod') ?? '55';
  const numeroNota = Math.trunc(toNumber(extractFirstTag(ideBlock, 'nNF'), 0));
  const serie = Math.trunc(toNumber(extractFirstTag(ideBlock, 'serie'), 1));
  const dataEmissaoRaw =
    extractFirstTag(ideBlock, 'dhEmi') ??
    extractFirstTag(ideBlock, 'dEmi') ??
    new Date().toISOString();
  const dataEmissaoData = normalizeIsoDate(dataEmissaoRaw);
  const naturezaOperacao = extractFirstTag(ideBlock, 'natOp') ?? 'OPERAÇÃO FISCAL';

  // 2. Emitente (suporta tanto CNPJ quanto Produtor Rural PF com CPF)
  const emitCnpj = extractFirstTag(emitBlock, 'CNPJ')?.replace(/\D/g, '') ?? null;
  const emitCpf = extractFirstTag(emitBlock, 'CPF')?.replace(/\D/g, '') ?? null;
  const emitDoc = emitCnpj ?? emitCpf ?? '';
  const enderEmit = extractFirstTag(emitBlock, 'enderEmit') ?? '';
  const emitNomeRazao = extractFirstTag(emitBlock, 'xNome') ?? 'Fornecedor Não Identificado';
  const emitNomeFantasia = extractFirstTag(emitBlock, 'xFant');

  // 3. Destinatário
  const destCnpj = extractFirstTag(destBlock, 'CNPJ')?.replace(/\D/g, '') ?? null;
  const destCpf = extractFirstTag(destBlock, 'CPF')?.replace(/\D/g, '') ?? null;
  const enderDest = extractFirstTag(destBlock, 'enderDest') ?? '';

  // 4. Itens <det nItem="...">
  const detBlocks = extractAllBlocks(xml, 'det');
  const itens: ParsedNfeItem[] = detBlocks.map((det, idx) => {
    const nItemMatch = det.attrs.match(/\bnItem=["'](\d+)["']/i);
    const numeroItem = nItemMatch?.[1] ? Number(nItemMatch[1]) : idx + 1;
    const prod = extractFirstTag(det.inner, 'prod') ?? det.inner;

    const descricaoOriginal = extractFirstTag(prod, 'xProd') ?? `Item ${numeroItem}`;
    const ncm = extractFirstTag(prod, 'NCM');
    const cfop = extractFirstTag(prod, 'CFOP');
    const cEANRaw = extractFirstTag(prod, 'cEAN');
    const eanGtin = cEANRaw && cEANRaw !== 'SEM GTIN' ? cEANRaw : null;

    const classificacao = sugerirCategoriaPorItemFiscal({
      ncm,
      descricao: descricaoOriginal,
      perfilFazenda,
    });

    return {
      numeroItem,
      codigoProdutoFornecedor: extractFirstTag(prod, 'cProd'),
      eanGtin,
      descricaoOriginal,
      ncm,
      cfop,
      unidadeComercial: extractFirstTag(prod, 'uCom') ?? 'UN',
      quantidadeComercial: toNumber(extractFirstTag(prod, 'qCom'), 1),
      valorUnitario: toNumber(extractFirstTag(prod, 'vUnCom'), 0),
      valorTotal: toNumber(extractFirstTag(prod, 'vProd'), 0),
      categoriaSugeridaId: classificacao.categoriaId,
      geraEntradaEstoque: classificacao.geraEntradaEstoque,
      confiancaClassificacao: classificacao.confianca,
    };
  });

  if (itens.length === 0) {
    throw new Error('XML da NF-e não contém nenhum item <det>.');
  }

  // Categoria principal sugerida é a do item de maior peso financeiro na nota
  const itemMaiorValor = [...itens].sort((a, b) => b.valorTotal - a.valorTotal)[0]!;
  const categoriaPrincipalSugeridaId = itemMaiorValor.categoriaSugeridaId;
  const cfopPrincipal = itemMaiorValor.cfop;

  // 5. Totais + detecção opcional de FUNRURAL destacado em observações de compra/venda rural
  const valorProdutos = toNumber(extractFirstTag(icmsTotBlock, 'vProd'), 0);
  const valorFrete = toNumber(extractFirstTag(icmsTotBlock, 'vFrete'), 0);
  const valorSeguro = toNumber(extractFirstTag(icmsTotBlock, 'vSeg'), 0);
  const valorDesconto = toNumber(extractFirstTag(icmsTotBlock, 'vDesc'), 0);
  const valorTotal = toNumber(extractFirstTag(icmsTotBlock, 'vNF'), valorProdutos);

  const infCpl = extractFirstTag(infAdicBlock, 'infCpl') ?? '';
  const funruralMatch = infCpl.match(/FUNRURAL[^0-9]*R?\$?\s*([\d.,]+)/i);
  const valorFunruralRetido = funruralMatch?.[1]
    ? toNumber(funruralMatch[1].replace(/\.(?=\d{3})/g, '').replace(',', '.'), 0)
    : 0;

  // 6. Duplicatas / Boletos <cobr><dup>
  const dupBlocks = extractAllBlocks(cobrBlock, 'dup');
  const duplicatas: ParsedNfeDuplicata[] =
    dupBlocks.length > 0
      ? dupBlocks.map((dup, idx) => ({
          numeroParcela: idx + 1,
          identificadorDuplicata: extractFirstTag(dup.inner, 'nDup') ?? String(idx + 1).padStart(3, '0'),
          dataVencimento: normalizeIsoDate(extractFirstTag(dup.inner, 'dVenc') ?? dataEmissaoData),
          valorParcela: toNumber(extractFirstTag(dup.inner, 'vDup'), 0),
        }))
      : [
          {
            numeroParcela: 1,
            identificadorDuplicata: '001',
            dataVencimento: dataEmissaoData,
            valorParcela: valorTotal,
          },
        ];

  // 7. Resumo amigável em linguagem "Pé no Barro" para o Card de 1 Toque
  const nomeFornecedorCurto = emitNomeFantasia || emitNomeRazao;
  const catMeta = CATEGORIAS_PADRAO_OLHO.find((c) => c.id === categoriaPrincipalSugeridaId);
  const categoriaPrincipalNome = catMeta?.nomeExibicao ?? 'Despesas Gerais';
  const itemPrincipal = itens[0]!;
  const extraItens = itens.length > 1 ? ` + ${itens.length - 1} item(ns)` : '';
  const valorFmt = valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const primeiroVenc = duplicatas[0]!.dataVencimento;

  return {
    modelo,
    chaveAcesso,
    hashArquivoSha256,
    numeroNota,
    serie,
    dataEmissao: dataEmissaoRaw,
    naturezaOperacao,
    cfopPrincipal,
    protocoloAutorizacao: extractFirstTag(protBlock, 'nProt'),
    emitente: {
      tipoDocumento: emitDoc.length === 11 ? 'CPF' : 'CNPJ',
      documento: emitDoc,
      nomeRazaoSocial: emitNomeRazao,
      nomeFantasia: emitNomeFantasia,
      inscricaoEstadual: extractFirstTag(emitBlock, 'IE'),
      uf: extractFirstTag(enderEmit, 'UF'),
      municipio: extractFirstTag(enderEmit, 'xMun'),
    },
    destinatario: {
      tipoDocumento: destCnpj ? 'CNPJ' : destCpf ? 'CPF' : 'SEM_DOC',
      documento: destCnpj ?? destCpf,
      nomeRazaoSocial: extractFirstTag(destBlock, 'xNome'),
      inscricaoEstadual: extractFirstTag(destBlock, 'IE'),
      uf: extractFirstTag(enderDest, 'UF'),
    },
    valores: {
      valorProdutos,
      valorFrete,
      valorSeguro,
      valorDesconto,
      valorFunruralRetido,
      valorTotal,
    },
    itens,
    duplicatas,
    categoriaPrincipalSugeridaId,
    resumoAmigavel: {
      tituloCurto: `${nomeFornecedorCurto} • NF ${numeroNota}`,
      textoExplicativo: `${itemPrincipal.quantidadeComercial} ${itemPrincipal.unidadeComercial} de ${itemPrincipal.descricaoOriginal}${extraItens} — Total R$ ${valorFmt}`,
      categoriaPrincipalNome,
      quantidadeParcelas: duplicatas.length,
      primeiroVencimento: primeiroVenc,
    },
  };
}
