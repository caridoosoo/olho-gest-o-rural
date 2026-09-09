/**
 * OLHO Ingestion — xml-adapter mirror (CJS) for the Node test harness.
 * Canonical logic lives in xml-adapter.ts.
 * CJS de propósito: ver lib/constants/categories.js.
 */

const XML_MAX_BYTES = 10 * 1024 * 1024;

function parseNFeXmlServerSide(xmlText) {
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

  const tag = (name) => {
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

  const itens = [];
  const descriptions = [];
  const detRe = /<det\b[^>]*>([\s\S]*?)<\/det>/gi;
  let det;
  let guard = 0;
  while ((det = detRe.exec(xmlText)) !== null) {
    if (++guard > 1000) throw new Error('XML_TOO_MANY_ITEMS');
    const body = det[1];
    const inner = (name) => {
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

function toNormalizedRecords(parsed) {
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

module.exports = { XML_MAX_BYTES, parseNFeXmlServerSide, toNormalizedRecords };
