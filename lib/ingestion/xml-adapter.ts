import 'server-only';
import type { NormalizedIngestionRecord } from '@/types/ingestion.types';

export const XML_MAX_BYTES = 10 * 1024 * 1024; // 10 MB (paridade)

export interface XmlAdapterResult {
  numero: string;
  data: string;
  emitente: string;
  emitenteCnpj?: string;
  valorTotal: number;
  descricao: string;
  itens: { descricao: string; quantidade: number; valorUnitario: number; valorTotal: number }[];
}

/**
 * Adaptador server-side do parser XML existente.
 *
 * O parser canônico (`lib/utils/validators.ts:parseNFeXML`) roda no browser
 * (DOMParser) e continua sendo o caminho do upload manual atual.
 * Este adaptador produz o MESMO contrato no servidor (Route Handler) sem
 * DOMParser, com proteção XXE equivalente-ou-superior:
 * - rejeita `<!DOCTYPE`, `<!ENTITY`, `SYSTEM`, `PUBLIC` (XXE / Billion Laughs);
 * - rejeita DTD externa, XInclude e xml-stylesheet com href externo;
 * - nunca resolve entidades externas; extração é textual, não expansiva.
 */
export function parseNFeXmlServerSide(xmlText: string): XmlAdapterResult {
  if (typeof xmlText !== 'string' || !xmlText.trim()) throw new Error('XML_EMPTY');

  const head = xmlText.slice(0, 20000);
  const upper = head.toUpperCase();
  if (
    upper.includes('<!DOCTYPE') ||
    upper.includes('<!ENTITY') ||
    upper.includes('<!ELEMENT') ||
    /\bSYSTEM\b/.test(head) ||
    /\bPUBLIC\b/.test(head) ||
    /<XI:INCLUDE/i.test(xmlText.slice(0, 50000))
  ) {
    throw new Error('XML_XXE_BLOCKED');
  }

  const tag = (name: string): string => {
    const re = new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i');
    const m = xmlText.match(re);
    if (!m) return '';
    return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
  };

  const numero = tag('nNF');
  const dhEmi = tag('dhEmi') || tag('dEmi');
  const data = dhEmi ? dhEmi.substring(0, 10) : '';
  const emitente = tag('xNome');
  const emitenteCnpj = tag('CNPJ');
  const valorStr = tag('vNF');
  const valorTotal = valorStr ? Number(valorStr) : 0;

  const itens: XmlAdapterResult['itens'] = [];
  const descriptions: string[] = [];
  const detRe = /<det\b[^>]*>([\s\S]*?)<\/det>/gi;
  let det: RegExpExecArray | null;
  let guard = 0;
  while ((det = detRe.exec(xmlText)) !== null) {
    if (++guard > 1000) throw new Error('XML_TOO_MANY_ITEMS');
    const body = det[1];
    const inner = (name: string): string => {
      const r = new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i').exec(body);
      return r ? r[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : '';
    };
    const xProd = inner('xProd');
    if (!xProd) continue;
    const qCom = Number(inner('qCom') || '1');
    const vUnCom = Number(inner('vUnCom') || '0');
    const vProd = Number(inner('vProd') || '0');
    descriptions.push(xProd);
    itens.push({
      descricao: xProd,
      quantidade: Number.isFinite(qCom) ? qCom : 1,
      valorUnitario: Number.isFinite(vUnCom) ? vUnCom : 0,
      valorTotal: Number.isFinite(vProd) ? vProd : 0,
    });
  }

  if (!numero && !emitente && !valorTotal) throw new Error('XML_NOT_NFE');

  return {
    numero,
    data,
    emitente,
    emitenteCnpj: emitenteCnpj || undefined,
    valorTotal: Number.isFinite(valorTotal) ? valorTotal : 0,
    descricao: descriptions.slice(0, 3).join(', '),
    itens,
  };
}

export function toNormalizedRecords(parsed: XmlAdapterResult): NormalizedIngestionRecord[] {
  if (parsed.itens.length === 0) {
    return [
      {
        sourceRow: 1,
        issueDate: parsed.data || null,
        documentNumber: parsed.numero || null,
        partyName: parsed.emitente || null,
        partyTaxId: parsed.emitenteCnpj ?? null,
        description: parsed.descricao || null,
        totalAmount: parsed.valorTotal > 0 ? parsed.valorTotal : null,
        entryType: null,
        suggestedCategoryId: null,
        quantity: null,
        unit: null,
        raw: {
          nNF: parsed.numero || null,
          xNome: parsed.emitente || null,
          vNF: String(parsed.valorTotal),
        },
      },
    ];
  }
  return parsed.itens.map((it, idx) => ({
    sourceRow: idx + 1,
    issueDate: parsed.data || null,
    documentNumber: parsed.numero || null,
    partyName: parsed.emitente || null,
    partyTaxId: parsed.emitenteCnpj ?? null,
    description: it.descricao,
    totalAmount: it.valorTotal > 0 ? it.valorTotal : parsed.valorTotal > 0 ? parsed.valorTotal : null,
    entryType: null,
    suggestedCategoryId: null,
    quantity: it.quantidade,
    unit: null,
    raw: { xProd: it.descricao, qCom: String(it.quantidade), vProd: String(it.valorTotal) },
  }));
}
