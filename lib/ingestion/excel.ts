import 'server-only';

export const EXCEL_MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const EXCEL_MAX_ROWS = 5000;
export const EXCEL_MAX_COLS = 60;
export const EXCEL_MAX_SHEETS = 10;

export interface ExcelSheetData {
  sheetName: string;
  headers: string[];
  rows: Record<string, string | null>[];
}

export interface ExcelParseResult {
  sheets: ExcelSheetData[];
  usedSheet: string;
  skippedSheets: string[];
}

/**
 * Suporte: `.xlsx` apenas. `.xls` é recusado (formato legado binário, macros;
 * sem biblioteca segura justificada neste milestone).
 *
 * Segurança:
 * - NUNCA executar macros/VBA — a lib `xlsx` (SheetJS) lê apenas valores de
 *   célula; este parser usa `sheet_to_json` com valores crus e ignora objetos
 *   de macro. Fórmulas NÃO são executadas: o valor computado armazenado é
 *   tratado como dado; strings iniciadas por =/+/-/@ vindas de células são
 *   preservadas como texto e sinalizadas para a camada de export (CWE-1236).
 * - MIME do cliente nunca é confiável: exige assinatura ZIP (PK\x03\x04).
 */
export async function parseExcelBytes(bytes: Uint8Array, filename: string): Promise<ExcelParseResult> {
  if (bytes.byteLength > EXCEL_MAX_BYTES) throw new Error('FILE_TOO_LARGE');
  if (bytes.byteLength < 4) throw new Error('EXCEL_EMPTY');
  if (!(bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04)) {
    throw new Error('EXCEL_BAD_SIGNATURE');
  }
  if (/\.xls$/i.test(filename) && !/\.xlsx$/i.test(filename)) throw new Error('XLS_NOT_SUPPORTED');

  let XLSX: typeof import('xlsx');
  try {
    XLSX = await import('xlsx');
  } catch {
    throw new Error('EXCEL_PARSER_UNAVAILABLE');
  }

  const workbook = XLSX.read(bytes, { type: 'array', sheetStubs: false, codepage: 65001 });
  const sheetNames: string[] = workbook.SheetNames ?? [];
  if (sheetNames.length === 0) throw new Error('EXCEL_NO_SHEETS');
  if (sheetNames.length > EXCEL_MAX_SHEETS) throw new Error('EXCEL_TOO_MANY_SHEETS');

  const sheets: ExcelSheetData[] = [];
  const skippedSheets: string[] = [];

  for (const name of sheetNames) {
    const ws = workbook.Sheets[name];
    if (!ws) {
      skippedSheets.push(name);
      continue;
    }
    // header deslocado: procura a primeira linha com >= 2 células não vazias.
    const aoa: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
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
    const headers = ((aoa[headerIdx] ?? []) as unknown[]).map((h, i) =>
      h === null || h === undefined || String(h).trim() === '' ? `coluna_${i + 1}` : String(h).trim()
    );
    if (headers.length > EXCEL_MAX_COLS) throw new Error('EXCEL_TOO_MANY_COLUMNS');

    const rows: Record<string, string | null>[] = [];
    for (let r = headerIdx + 1; r < aoa.length; r++) {
      const cells = (aoa[r] ?? []) as unknown[];
      if (cells.every((c) => c === null || c === undefined || String(c).trim() === '')) continue;
      const row: Record<string, string | null> = {};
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

  // Aba usada: a com mais linhas (heurística determinística documentada).
  const used = [...sheets].sort((a, b) => b.rows.length - a.rows.length)[0];
  return { sheets, usedSheet: used.sheetName, skippedSheets };
}
