import 'server-only';

export const CSV_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const CSV_MAX_ROWS = 5000;
export const CSV_MAX_COLS = 60;

export interface CsvParseResult {
  headers: string[];
  rows: Record<string, string | null>[];
  delimiter: string;
  encoding: 'utf8' | 'latin1';
}

const CANDIDATE_DELIMITERS = [';', ',', '\t', '|'] as const;

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export function decodeCsvBytes(bytes: Uint8Array): { text: string; encoding: 'utf8' | 'latin1' } {
  try {
    const strict = new TextDecoder('utf-8', { fatal: true });
    return { text: stripBom(strict.decode(bytes)), encoding: 'utf8' };
  } catch {
    const loose = new TextDecoder('latin1');
    return { text: stripBom(loose.decode(bytes)), encoding: 'latin1' };
  }
}

function splitLines(text: string): string[] {
  return text.split(/\r\n|\r|\n/);
}

/** Minimal RFC-4180-ish field splitter for one line. */
function splitRecord(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields.map((f) => f.trim());
}

function scoreDelimiter(firstLines: string[], delimiter: string): number {
  const counts = firstLines.map((l) => splitRecord(l, delimiter).length);
  if (counts.some((c) => c < 2)) return 0;
  const first = counts[0];
  let stable = 0;
  for (const c of counts) if (c === first) stable++;
  return stable * 100 + Math.min(first, CSV_MAX_COLS);
}

export function detectDelimiter(text: string): string {
  const lines = splitLines(text).filter((l) => l.trim() !== '').slice(0, 5);
  if (lines.length === 0) throw new Error('CSV_EMPTY');
  let best = ';';
  let bestScore = -1;
  for (const d of CANDIDATE_DELIMITERS) {
    const s = scoreDelimiter(lines, d);
    if (s > bestScore) {
      bestScore = s;
      best = d;
    }
  }
  // Single-column files fall back to ';' and are validated downstream.
  return best;
}

export function parseCsvText(text: string): CsvParseResult {
  const clean = stripBom(text);
  if (!clean.trim()) throw new Error('CSV_EMPTY');
  const delimiter = detectDelimiter(clean);
  const rawLines = splitLines(clean);
  // Re-join quoted multiline records simply: accumulate until quotes balance.
  const records: string[][] = [];
  let buffer = '';
  const flush = (rec: string) => {
    records.push(splitRecord(rec, delimiter));
  };
  for (const line of rawLines) {
    if (line.trim() === '' && buffer === '') continue;
    buffer = buffer === '' ? line : buffer + '\n' + line;
    const quotes = (buffer.match(/"/g) || []).length;
    if (quotes % 2 === 0) {
      flush(buffer);
      buffer = '';
    }
    if (records.length > CSV_MAX_ROWS + 1) throw new Error('CSV_TOO_MANY_ROWS');
  }
  if (buffer.trim() !== '') flush(buffer);
  if (records.length === 0) throw new Error('CSV_EMPTY');

  const headers = records[0].map((h) => h.trim());
  if (headers.length > CSV_MAX_COLS) throw new Error('CSV_TOO_MANY_COLUMNS');
  if (headers.every((h) => h === '')) throw new Error('CSV_MISSING_HEADER');

  const rows: Record<string, string | null>[] = [];
  for (let i = 1; i < records.length; i++) {
    const cells = records[i];
    // Skip fully-empty trailing lines.
    if (cells.every((c) => c === '')) continue;
    const row: Record<string, string | null> = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c] === '' ? `coluna_${c + 1}` : headers[c];
      row[key] = (cells[c] ?? '').trim() === '' ? null : (cells[c] ?? '').trim();
    }
    rows.push(row);
    if (rows.length > CSV_MAX_ROWS) throw new Error('CSV_TOO_MANY_ROWS');
  }
  if (rows.length === 0) throw new Error('CSV_NO_DATA_ROWS');

  return { headers, rows, delimiter, encoding: 'utf8' };
}

export function parseCsvBytes(bytes: Uint8Array): CsvParseResult {
  if (bytes.byteLength > CSV_MAX_BYTES) throw new Error('FILE_TOO_LARGE');
  if (bytes.byteLength === 0) throw new Error('CSV_EMPTY');
  const { text, encoding } = decodeCsvBytes(bytes);
  const parsed = parseCsvText(text);
  return { ...parsed, encoding };
}
