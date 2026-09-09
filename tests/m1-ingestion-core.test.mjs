/**
 * Milestone 1 — Unified Ingestion Core: XML / CSV / mapping / normalize / dedup.
 * Pure ESM harness (no external deps). Fails closed: throws when any assertion fails.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sha256HexText, sha256HexBytes, dedupKey } from '../lib/ingestion/checksum.js';
import { parseCsvText, parseCsvBytes, detectDelimiter, decodeCsvBytes } from '../lib/ingestion/csv.js';
import {
  mapHeaders,
  requiredFieldGaps,
  normalizeHeader,
  MAPPING_CONFIDENCE_THRESHOLD,
} from '../lib/ingestion/mapping.js';
import {
  extensionOf,
  sanitizeFilename,
  sniffMismatch,
  parseAmountBR,
  parseDateBR,
  normalizeTabularRows,
} from '../lib/ingestion/normalize.js';
import { decideDedup } from '../lib/ingestion/deduplication.js';
import { parseNFeXmlServerSide, toNormalizedRecords } from '../lib/ingestion/xml-adapter.js';
import { parseExcelBytes } from '../lib/ingestion/excel.js';
import { normalizeTabularRows as normalizeRows } from '../lib/ingestion/normalize.js';

const NFE_SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe">
  <NFe><infNFe>
    <ide><nNF>12345</nNF><dhEmi>2026-03-10T10:00:00-03:00</dhEmi></ide>
    <emit><xNome>Agro Fornecedor LTDA</xNome><CNPJ>12345678000195</CNPJ></emit>
    <total><ICMSTot><vNF>1500.50</vNF></ICMSTot></total>
    <det nItem="1"><prod><xProd>Vacina Brucelose 50ml</xProd><qCom>10</qCom><vUnCom>150.05</vUnCom><vProd>1500.50</vProd></prod></det>
  </infNFe></NFe>
</nfeProc>`;

test('M1 ingestion core', async () => {
  // ---- checksum / dedup key ----
  const h1 = sha256HexText('mesmo-conteudo');
  const h2 = sha256HexText('mesmo-conteudo');
  const h3 = sha256HexText('outro-conteudo');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.match(h1, /^[0-9a-f]{64}$/);
  assert.equal(sha256HexBytes(new TextEncoder().encode('abc')), sha256HexText('abc'));
  const k1 = dedupKey({ organizationId: 'o1', farmId: 'f1', source: 'manual_csv', checksum: h1 });
  const k2 = dedupKey({ organizationId: 'o1', farmId: 'f1', source: 'manual_csv', checksum: h1 });
  const k3 = dedupKey({ organizationId: 'o1', farmId: 'f1', source: 'manual_csv', checksum: h1 });
  assert.equal(k1, k2);
  assert.equal(k1, k3);
  // filename is not part of the key (documented policy)
  assert.ok(!k1.includes('nota.csv'));

  // ---- dedup decisions ----
  assert.deepEqual(decideDedup({ checksumSeenInScope: false, sameFarm: true }), {
    isDuplicate: false,
    reason: 'FIRST_SEEN',
  });
  assert.deepEqual(decideDedup({ checksumSeenInScope: true, sameFarm: true }), {
    isDuplicate: true,
    reason: 'SAME_CONTENT_SAME_SCOPE',
  });
  assert.deepEqual(decideDedup({ checksumSeenInScope: true, sameFarm: false }), {
    isDuplicate: false,
    reason: 'SAME_CONTENT_DIFFERENT_SCOPE_ALLOWED',
  });

  // ---- XML: valid ----
  const parsed = parseNFeXmlServerSide(NFE_SAMPLE);
  assert.equal(parsed.numero, '12345');
  assert.equal(parsed.emitente, 'Agro Fornecedor LTDA');
  assert.equal(parsed.emitenteCnpj, '12345678000195');
  assert.equal(parsed.valorTotal, 1500.5);
  assert.equal(parsed.itens.length, 1);
  assert.equal(parsed.itens[0].descricao, 'Vacina Brucelose 50ml');
  const nrecs = toNormalizedRecords(parsed);
  assert.equal(nrecs.length, 1);
  assert.equal(nrecs[0].documentNumber, '12345');
  assert.equal(nrecs[0].totalAmount, 1500.5);

  // ---- XML: XXE blocked ----
  assert.throws(
    () =>
      parseNFeXmlServerSide(
        `<?xml version="1.0"?><!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><nfe>&xxe;</nfe>`
      ),
    /XML_XXE_BLOCKED/
  );
  // ---- XML: invalid / truncated / empty ----
  assert.throws(() => parseNFeXmlServerSide(''), /XML_EMPTY/);
  assert.throws(() => parseNFeXmlServerSide('   '), /XML_EMPTY/);
  assert.throws(() => parseNFeXmlServerSide('<nota><foo>Oi</foo></nota>'), /XML_NOT_NFE/);
  assert.throws(() => parseNFeXmlServerSide('<nfe><ide><serie>1</serie></ide></nfe>'), /XML_NOT_NFE/);

  // ---- CSV: semicolon pt-BR ----
  const csv = `Data;Fornecedor;Valor;Numero\n10/03/2026;Agro Sul;1.234,56;000123\n11/03/2026;Posto BR;450,25;000124\n`;
  const p = parseCsvText(csv);
  assert.equal(p.delimiter, ';');
  assert.equal(p.rows.length, 2);
  assert.equal(detectDelimiter(csv), ';');

  // ---- CSV: comma + quotes + multiline ----
  const csv2 = `data,fornecedor,valor\n"2026-03-10","Agro, Sul","1234.56"\n`;
  const p2 = parseCsvText(csv2);
  assert.equal(p2.delimiter, ',');
  assert.equal(p2.rows[0]['fornecedor'], 'Agro, Sul');

  // ---- CSV: BOM + encoding ----
  const withBom = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode(csv)]);
  const pb = parseCsvBytes(withBom);
  assert.equal(pb.encoding, 'utf8');
  assert.deepEqual(pb.headers, ['Data', 'Fornecedor', 'Valor', 'Numero']);
  const latin = new Uint8Array([0xe7, 0xe3, 0x6f, 0x0a, 0x31, 0x0a]); // "ção\n1\n" em latin1
  assert.equal(decodeCsvBytes(latin).encoding, 'latin1');

  // ---- CSV: empty / headerless / no-data ----
  assert.throws(() => parseCsvText(''), /CSV_EMPTY/);
  assert.throws(() => parseCsvText(';;;\n;;;\n'), /CSV_MISSING_HEADER/);
  assert.throws(() => parseCsvText('a;b\n'), /CSV_NO_DATA_ROWS/);

  // ---- mapping: aliases pt-BR ----
  assert.equal(normalizeHeader('Dt.'), 'dt');
  assert.ok(MAPPING_CONFIDENCE_THRESHOLD === 0.55);
  const m = mapHeaders(['Data', 'FORNEC.', 'Valor Total', 'coluna_misteriosa_xyz']);
  const fields = new Map(m.mapping.map((x) => [x.header, x.field]));
  assert.equal(fields.get('Data'), 'issue_date');
  assert.equal(fields.get('FORNEC.'), 'party_name');
  assert.equal(fields.get('Valor Total'), 'total_amount');
  assert.equal(m.reviewQuestions.length, 1);
  assert.equal(m.reviewQuestions[0].code, 'UNKNOWN_COLUMN');
  assert.equal(requiredFieldGaps(m.mapping).length, 0);
  const m2 = mapHeaders(['data', 'fornecedor']);
  assert.equal(requiredFieldGaps(m2.mapping)[0].code, 'MISSING_REQUIRED');

  // ---- amounts pt-BR ----
  assert.equal(parseAmountBR('1.234,56'), 1234.56);
  assert.equal(parseAmountBR('1.250'), 1250);
  assert.equal(parseAmountBR('1.500.000'), 1500000);
  assert.equal(parseAmountBR('45,50'), 45.5);
  assert.equal(parseAmountBR('R$ 15.400,50'), 15400.5);
  assert.equal(parseAmountBR(null), null);
  assert.equal(parseAmountBR(''), null);
  assert.equal(parseAmountBR('abc'), null);

  // ---- dates ----
  assert.equal(parseDateBR('10/03/2026'), '2026-03-10');
  assert.equal(parseDateBR('2026-03-10'), '2026-03-10');
  assert.equal(parseDateBR('32/13/2026'), null);
  assert.equal(parseDateBR(null), null);

  // ---- normalize rows: valid + rejected counting ----
  const rows = [
    { Data: '10/03/2026', Fornecedor: 'Agro Sul', Valor: '1.234,56' },
    { Data: '11/03/2026', Fornecedor: 'Ruim', Valor: 'abc' },
    { Data: '12/03/2026', Fornecedor: 'Zero', Valor: '0' },
  ];
  const mm = mapHeaders(['Data', 'Fornecedor', 'Valor']);
  const norm = normalizeTabularRows(rows, mm.mapping);
  assert.equal(norm.records.length, 1);
  assert.equal(norm.rejected, 2);
  assert.equal(norm.records[0].totalAmount, 1234.56);
  assert.equal(norm.records[0].issueDate, '2026-03-10');

  // ---- Excel E2E (live xlsx lib): shifted header, skipped sheet, aliases ----
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([
      ['Relatorio'],
      ['Data', 'Fornec.', 'Valor Total'],
      ['10/03/2026', 'Agro Sul', '1.234,56'],
      ['11/03/2026', 'Posto BR', '450,25'],
    ]),
    'Lancamentos'
  );
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['x']]), 'Vazia');
  const xbuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  const ex = await parseExcelBytes(new Uint8Array(xbuf), 'lanc.xlsx');
  assert.equal(ex.usedSheet, 'Lancamentos');
  assert.deepEqual(ex.skippedSheets, ['Vazia']);
  const sheet = ex.sheets.find((s) => s.sheetName === ex.usedSheet);
  const xm = mapHeaders(sheet.headers);
  assert.equal(xm.reviewQuestions.length, 0);
  const xnorm = normalizeRows(sheet.rows, xm.mapping);
  assert.equal(xnorm.records.length, 2);
  assert.equal(xnorm.rejected, 0);
  assert.equal(xnorm.records[0].totalAmount, 1234.56);
  assert.equal(xnorm.records[0].issueDate, '2026-03-10');
  assert.equal(xnorm.records[0].partyName, 'Agro Sul');
  // .xls refused, bad signature refused
  await assert.rejects(parseExcelBytes(new Uint8Array(xbuf), 'old.xls'), /XLS_NOT_SUPPORTED/);
  await assert.rejects(
    parseExcelBytes(new TextEncoder().encode('not a zip'), 'f.xlsx'),
    /EXCEL_BAD_SIGNATURE/
  );

  // ---- envelope validation ----
  assert.equal(extensionOf('nota.xml'), 'xml');
  assert.equal(extensionOf('plan.XLSX'), 'xlsx');
  assert.equal(extensionOf('rel.csv'), 'csv');
  assert.equal(extensionOf('virus.exe'), null);
  assert.equal(extensionOf('semextensao'), null);
  assert.equal(sanitizeFilename('../../etc/passwd').ok, false);
  assert.equal(sanitizeFilename('C:\\win\\x.csv').ok, false);
  assert.equal(sanitizeFilename('nota 01.csv').ok, true);
  // content-type fraud
  const fakeXlsx = new TextEncoder().encode('not a zip at all, just text');
  assert.equal(sniffMismatch('xlsx', fakeXlsx, 'application/octet-stream'), true);
  const realXml = new TextEncoder().encode('<nfe><nNF>1</nNF></nfe>');
  assert.equal(sniffMismatch('xml', realXml, 'text/xml'), false);
  const notXml = new TextEncoder().encode('MZ binary blob');
  assert.equal(sniffMismatch('xml', notXml, 'text/xml'), true);
});
