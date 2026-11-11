import { createHash } from 'node:crypto';
import type { BancoRuralHomologado, ItemExtratoBancario } from '@olho/shared';

function parseOfxDate(rawDate: string): string {
  const digits = rawDate.replace(/\D/g, '');
  if (digits.length >= 8) {
    const y = digits.slice(0, 4);
    const m = digits.slice(4, 6);
    const d = digits.slice(6, 8);
    return `${y}-${m}-${d}`;
  }
  return new Date().toISOString().slice(0, 10);
}

function parseOfxTag(block: string, tag: string): string | null {
  // OFX pode vir com <TAG>valor</TAG> ou <TAG>valor\n (SGML OFX 1.x)
  const regex = new RegExp(`<(?:${tag})>([^\r\n<]+)(?:<\\/${tag}>)?`, 'i');
  const match = block.match(regex);
  return match?.[1]?.trim() ?? null;
}

export function parseOfxExtratoBancario(
  conteudoOfx: string,
  bancoHint?: BancoRuralHomologado,
): ItemExtratoBancario[] {
  const itens: ItemExtratoBancario[] = [];

  // Isola cada bloco <STMTTRN>...</STMTTRN> ou <STMTTRN> até o próximo <STMTTRN> ou </BANKTRANLIST>
  const trnRegex = /<STMTTRN>([\s\S]*?)(?:<\/STMTTRN>|(?=<STMTTRN>)|(?=<\/BANKTRANLIST>)|$)/gi;
  const matches = conteudoOfx.matchAll(trnRegex);

  let idx = 0;
  for (const match of matches) {
    const block = match[1]?.trim();
    if (!block) continue;
    idx += 1;

    const trnType = (parseOfxTag(block, 'TRNTYPE') ?? '').toUpperCase();
    const dtPostedRaw = parseOfxTag(block, 'DTPOSTED') ?? '';
    const trnAmtRaw = parseOfxTag(block, 'TRNAMT') ?? '0';
    const fitIdRaw = parseOfxTag(block, 'FITID');
    const memoRaw = parseOfxTag(block, 'MEMO') ?? parseOfxTag(block, 'NAME') ?? 'Lançamento Bancário';
    const docRef = parseOfxTag(block, 'CHECKNUM') ?? parseOfxTag(block, 'REFNUM') ?? undefined;

    const dataTransacao = parseOfxDate(dtPostedRaw);
    const numAmt = Number(trnAmtRaw.replace(',', '.'));
    const valorAbs = Math.abs(Number.isFinite(numAmt) ? numAmt : 0);
    if (valorAbs === 0) continue;

    // Se o valor for negativo ou TRNTYPE for DEBIT/PAYMENT/FEE/CHECK -> débito
    const tipoTransacao: 'credito' | 'debito' =
      numAmt < 0 || ['DEBIT', 'PAYMENT', 'FEE', 'CHECK', 'SRVCHG'].includes(trnType)
        ? 'debito'
        : 'credito';

    // FITID ou hash determinístico único incluindo banco, docRef e índice sequencial da linha
    const fitId =
      fitIdRaw ??
      createHash('sha256')
        .update(`${bancoHint ?? 'ofx'}|${dataTransacao}|${tipoTransacao}|${valorAbs}|${memoRaw}|${docRef ?? ''}|${idx}`)
        .digest('hex')
        .slice(0, 32);

    itens.push({
      fitId,
      dataTransacao,
      tipoTransacao,
      valor: Number(valorAbs.toFixed(2)),
      memo: memoRaw.slice(0, 255),
      documentoReferencia: docRef ? docRef.slice(0, 80) : undefined,
    });
  }

  return itens;
}

export function parseCsvExtratoBancario(
  conteudoCsv: string,
  _bancoHint?: BancoRuralHomologado,
): ItemExtratoBancario[] {
  const linhas = conteudoCsv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const itens: ItemExtratoBancario[] = [];

  for (let idx = 0; idx < linhas.length; idx++) {
    const linha = linhas[idx]!;
    // Ignora cabeçalhos clássicos
    if (/data|historico|descri[cç]|valor|saldo|lan[cç]amento/i.test(linha) && idx <= 2) {
      continue;
    }

    const separador = linha.includes(';') ? ';' : ',';
    const colunas = linha.split(separador).map((c) => c.trim().replace(/^['"]|['"]$/g, ''));
    if (colunas.length < 3) continue;

    // Tenta encontrar a data na primeira ou segunda coluna
    let dataIso: string | null = null;
    let memo = '';
    let valorStr = '';

    for (const col of colunas) {
      // Formato DD/MM/AAAA ou AAAA-MM-DD
      const brDate = col.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (brDate) {
        dataIso = `${brDate[3]}-${brDate[2]}-${brDate[1]}`;
        continue;
      }
      const isoDate = col.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (isoDate) {
        dataIso = col;
        continue;
      }
      // Valor financeiro (ex.: -1.500,00 ou 1500.00 ou 450,20 D)
      if (/^[-+]?R?\$?\s*[\d.,]+\s*[CD]?$/i.test(col) && !valorStr && /\d/.test(col)) {
        valorStr = col;
        continue;
      }
      // Texto do histórico
      if (!memo && col.length > 2 && !/^\d+$/.test(col)) {
        memo = col;
      }
    }

    if (!dataIso || !valorStr) continue;

    let num = Number(
      valorStr
        .replace(/R?\$|\s/gi, '')
        .replace(/\.(?=\d{3})/g, '')
        .replace(',', '.')
        .replace(/[CD]$/i, ''),
    );
    if (!Number.isFinite(num)) continue;

    const isDebito =
      valorStr.toUpperCase().includes('D') ||
      valorStr.startsWith('-') ||
      num < 0;
    const valorAbs = Math.abs(num);
    if (valorAbs === 0) continue;

    const tipoTransacao: 'credito' | 'debito' = isDebito ? 'debito' : 'credito';
    const memoFinal = memo || 'Lançamento CSV';

    const fitId = createHash('sha256')
      .update(`${dataIso}|${tipoTransacao}|${valorAbs}|${memoFinal}|${idx}`)
      .digest('hex')
      .slice(0, 32);

    itens.push({
      fitId,
      dataTransacao: dataIso,
      tipoTransacao,
      valor: Number(valorAbs.toFixed(2)),
      memo: memoFinal.slice(0, 255),
    });
  }

  return itens;
}

export function parseExtratoBancarioRural(
  conteudo: string,
  tipo: 'ofx' | 'csv',
  bancoHint?: BancoRuralHomologado,
): ItemExtratoBancario[] {
  if (tipo === 'ofx' || conteudo.includes('<OFX>') || conteudo.includes('<STMTTRN>')) {
    return parseOfxExtratoBancario(conteudo, bancoHint);
  }
  return parseCsvExtratoBancario(conteudo, bancoHint);
}

export function gerarOfxExemploRural(params: {
  banco: BancoRuralHomologado;
  parcelasPendentes?: Array<{
    id: string;
    descricao: string;
    dataVencimento: string;
    valorLiquido: number;
    natureza: 'despesa' | 'receita';
  }>;
}): string {
  const codigoFebraban =
    params.banco === 'banco_do_brasil' ? '001' : params.banco === 'sicoob' ? '756' : '748';
  const nomeBanco =
    params.banco === 'banco_do_brasil'
      ? 'BANCO DO BRASIL AGRO'
      : params.banco === 'sicoob'
        ? 'SICOOB CREDICERRADO'
        : 'COOP SICREDI UNIAO RURAL';

  const hojeIso = new Date().toISOString().slice(0, 10);
  const toOfxDt = (iso: string) => `${iso.replace(/-/g, '')}120000[-3:BRT]`;

  const blocos: string[] = [];
  const pendentes = (params.parcelasPendentes ?? []).slice(0, 2);

  for (let i = 0; i < pendentes.length; i++) {
    const p = pendentes[i]!;
    const trnType = p.natureza === 'receita' ? 'CREDIT' : 'DEBIT';
    const signedAmt =
      p.natureza === 'receita'
        ? p.valorLiquido.toFixed(2)
        : (-Math.abs(p.valorLiquido)).toFixed(2);
    const prefix = p.natureza === 'receita' ? 'TED RECEBIDA SAFRA/GADO' : 'LIQ BOLETO RURAL';
    blocos.push(`<STMTTRN>
<TRNTYPE>${trnType}
<DTPOSTED>${toOfxDt(p.dataVencimento)}
<TRNAMT>${signedAmt}
<FITID>${codigoFebraban}-EX-${p.id.slice(0, 12)}
<MEMO>${prefix} - ${p.descricao.slice(0, 48).toUpperCase()}
</STMTTRN>`);
  }

  if (blocos.length === 0) {
    blocos.push(`<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>${toOfxDt(hojeIso)}
<TRNAMT>-1450.00
<FITID>${codigoFebraban}-EX-BOLETO-SAL-001
<MEMO>LIQ BOLETO CASA DO FAZENDEIRO SAL MINERAL
</STMTTRN>`);
  }

  blocos.push(`<STMTTRN>
<TRNTYPE>FEE
<DTPOSTED>${toOfxDt(hojeIso)}
<TRNAMT>-42.90
<FITID>${codigoFebraban}-EX-TARIFA-MENSAL-202611
<MEMO>TARIFA PACOTE CONTA PRODUTOR ${nomeBanco}
</STMTTRN>`);

  blocos.push(`<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>${toOfxDt(hojeIso)}
<TRNAMT>-380.00
<FITID>${codigoFebraban}-EX-PIX-BORRACHARIA-202611
<MEMO>PIX ENVIADO BORRACHARIA REPARO PNEU TRATOR
</STMTTRN>`);

  return `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:UTF-8
<OFX>
<BANKMSGSRSV1>
<STMTTRNRS>
<STMTRS>
<CURDEF>BRL
<BANKACCTFROM>
<BANKID>${codigoFebraban}
<ACCTID>00045892-1
<ACCTTYPE>CHECKING
</BANKACCTFROM>
<BANKTRANLIST>
${blocos.join('\n')}
</BANKTRANLIST>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;
}
