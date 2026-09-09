/**
 * OLHO Ingestion — excel mirror (CJS) for the Node test harness.
 * Canonical logic lives in excel.ts; this file must stay behavior-equivalent.
 * CJS de propósito: ver lib/constants/categories.js.
 * Supports .xlsx only; .xls is refused with XLS_NOT_SUPPORTED.
 */

const EXCEL_MAX_BYTES = 10 * 1024 * 1024;
const EXCEL_MAX_ROWS = 5000;
const EXCEL_MAX_COLS = 60;
const EXCEL_MAX_SHEETS = 10;

async function parseExcelBytes(bytes, filename) {
  if (bytes.byteLength > EXCEL_MAX_BYTES) throw new Error('FILE_TOO_LARGE');
  if (bytes.byteLength < 4) throw new Error('EXCEL_EMPTY');
  if (!(bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04)) {
    throw new Error('EXCEL_BAD_SIGNATURE');
  }
  if (/\.xls$/i.test(filename) && !/\.xlsx$/i.test(filename)) throw new Error('XLS_NOT_SUPPORTED');

  let XLSX;
  try {
    XLSX = await import('xlsx');
  } catch {
    throw new Error('EXCEL_PARSER_UNAVAILABLE');
  }

  const workbook = XLSX.read(bytes, { type: 'array', sheetStubs: false, codepage: 65001 });
  const sheetNames = workbook.SheetNames ?? [];
  if (sheetNames.length === 0) throw new Error('EXCEL_NO_SHEETS');
  if (sheetNames.length > EXCEL_MAX_SHEETS) throw new Error('EXCEL_TOO_MANY_SHEETS');

  const sheets = [];
  const skippedSheets = [];

  for (const name of sheetNames) {
    const ws = workbook.Sheets[name];
    if (!ws) {
      skippedSheets.push(name);
      continue;
    }
    const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
    let headerIdx = -1;
    for (let i = 0; i < Math.min(aoa.length, 20); i++) {
      const nonEmpty = (aoa[i] ?? []).filter((c) => c !== null && c !== undefined && String(c).trim() !== '');
      if (nonEmpty.length >= 2) {
        headerIdx = i;
        break;
      }
    }
    if (headerIdx === -1) {
      skippedSheets.push(name);
      continue;
    }
    const headers = (aoa[headerIdx] ?? []).map((h, i) =>
      h === null || h === undefined || String(h).trim() === '' ? `coluna_${i + 1}` : String(h).trim()
    );
    if (headers.length > EXCEL_MAX_COLS) throw new Error('EXCEL_TOO_MANY_COLUMNS');

    const rows = [];
    for (let r = headerIdx + 1; r < aoa.length; r++) {
      const cells = aoa[r] ?? [];
      if (cells.every((c) => c === null || c === undefined || String(c).trim() === '')) continue;
      const row = {};
      for (let c = 0; c < headers.length; c++) {
        const v = cells[c];
        row[headers[c]] = v === null || v === undefined || String(v).trim() === '' ? null : String(v).trim();
      }
      rows.push(row);
      if (rows.length > EXCEL_MAX_ROWS) throw new Error('EXCEL_TOO_MANY_ROWS');
    }
    if (rows.length === 0) {
      skippedSheets.push(name);
      continue;
    }
    sheets.push({ sheetName: name, headers, rows });
  }

  if (sheets.length === 0) throw new Error('EXCEL_NO_DATA_SHEETS');

  const used = [...sheets].sort((a, b) => b.rows.length - a.rows.length)[0];
  return { sheets, usedSheet: used.sheetName, skippedSheets };
}

module.exports = { EXCEL_MAX_BYTES, EXCEL_MAX_ROWS, EXCEL_MAX_COLS, EXCEL_MAX_SHEETS, parseExcelBytes };
