/**
 * OLHO Ingestion — normalize mirror (CJS) for the Node test harness.
 * Canonical logic lives in normalize.ts; this file must stay behavior-equivalent.
 * CJS de propósito: ver lib/constants/categories.js.
 */

const INGESTION_MAX_BYTES = 10 * 1024 * 1024;
const INGESTION_ALLOWED_EXTENSIONS = ['xml', 'xlsx', 'csv'];

const EXTENSION_SIGNATURES = {
  xml: { mimes: ['text/xml', 'application/xml', 'text/plain', ''] },
  xlsx: {
    mimes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/octet-stream',
      'application/zip',
      '',
    ],
    magic: [[0x50, 0x4b, 0x03, 0x04]],
  },
  csv: { mimes: ['text/csv', 'text/plain', 'application/vnd.ms-excel', ''] },
};

function extensionOf(filename) {
  const parts = filename.split('.');
  if (parts.length < 2) return null;
  const ext = (parts.pop() || '').toLowerCase();
  if (INGESTION_ALLOWED_EXTENSIONS.includes(ext)) return ext;
  return null;
}

function sanitizeFilename(filename) {
  if (/[\\/]/.test(filename) || filename.includes('..')) return { ok: false, error: 'FILENAME_PATH_TRAVERSAL' };
  if (filename.length === 0 || filename.length > 255) return { ok: false, error: 'FILENAME_INVALID_LENGTH' };
  if (/[<>:"|?*\u0000-\u001f]/.test(filename)) return { ok: false, error: 'FILENAME_INVALID_CHARS' };
  return { ok: true, name: filename };
}

function sniffMismatch(ext, bytes, claimedMime) {
  const sig = EXTENSION_SIGNATURES[ext];
  if (ext === 'xlsx' && bytes.byteLength >= 4 && sig.magic) {
    const head = [bytes[0], bytes[1], bytes[2], bytes[3]];
    const isZip = sig.magic.some((m) => m.every((b, i) => b === head[i]));
    if (!isZip) return true;
  }
  if (ext === 'xml' && bytes.byteLength > 0) {
    const sample = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 200)).trimStart();
    if (sample.length > 0 && !sample.startsWith('<')) return true;
  }
  if (claimedMime !== null && claimedMime !== '') {
    const lower = claimedMime.toLowerCase().split(';')[0].trim();
    if (!sig.mimes.includes(lower)) {
      const textish = lower.startsWith('text/') || lower === 'application/xml';
      const extExpectsText = ext === 'xml' || ext === 'csv';
      if (textish !== extExpectsText && !(ext === 'csv' && lower === 'application/vnd.ms-excel')) return true;
    }
  }
  return false;
}

function parseAmountBR(raw) {
  if (raw === null) return null;
  const s = String(raw).trim().replace(/^R\$\s?/, '').replace(/\s/g, '');
  if (s === '' || s === '-' || s === ',') return null;
  const negative = s.startsWith('-') || (s.startsWith('(') && s.endsWith(')'));
  const digits = s.replace(/[()]/g, '');
  let normalized;
  if (digits.includes(',') && digits.includes('.')) {
    const lastComma = digits.lastIndexOf(',');
    const lastDot = digits.lastIndexOf('.');
    normalized = lastComma > lastDot ? digits.replace(/\./g, '').replace(',', '.') : digits.replace(/,/g, '');
  } else if (digits.includes(',')) {
    normalized = digits.replace(',', '.');
  } else if (digits.includes('.')) {
    const dots = (digits.match(/\./g) || []).length;
    if (dots > 1 || /^[-+]?\d+\.\d{3}$/.test(digits)) normalized = digits.replace(/\./g, '');
    else normalized = digits;
  } else {
    normalized = digits;
  }
  const val = Number(normalized);
  if (!Number.isFinite(val)) return null;
  return negative ? -Math.abs(val) : val;
}

function parseDateBR(raw) {
  if (raw === null) return null;
  const s = String(raw).trim().slice(0, 10);
  let d;
  let m;
  let y;
  const br = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (br) {
    d = br[1].padStart(2, '0');
    m = br[2].padStart(2, '0');
    y = br[3].length === 2 ? `20${br[3]}` : br[3];
  } else if (iso) {
    y = iso[1];
    m = iso[2].padStart(2, '0');
    d = iso[3].padStart(2, '0');
  } else {
    return null;
  }
  const mi = Number(m);
  const di = Number(d);
  if (mi < 1 || mi > 12 || di < 1 || di > 31) return null;
  return `${y}-${m}-${d}`;
}

function sanitizeError(code, message) {
  return { code, message: String(message).slice(0, 300) };
}

function normalizeTabularRows(rows, mapping) {
  const byHeader = new Map(mapping.map((m) => [m.header, m.field]));
  const records = [];
  let rejected = 0;

  rows.forEach((row, idx) => {
    const get = (field) => {
      for (const [header, f] of byHeader) {
        if (f === field) {
          const v = row[header];
          if (v !== null && v !== undefined && String(v).trim() !== '') return String(v);
        }
      }
      return null;
    };

    const totalRaw = get('total_amount');
    const totalAmount = parseAmountBR(totalRaw);
    if (totalAmount === null || !(totalAmount > 0)) {
      rejected++;
      return;
    }

    const raw = {};
    for (const [k, v] of Object.entries(row)) raw[k] = v;

    records.push({
      sourceRow: idx + 1,
      issueDate: parseDateBR(get('issue_date')),
      documentNumber: get('document_number'),
      partyName: get('party_name'),
      partyTaxId: get('party_tax_id'),
      description: get('description'),
      totalAmount,
      entryType: inferEntryType(get('entry_type')),
      suggestedCategoryId: null,
      quantity: parseQuantity(get('quantity')),
      unit: get('unit'),
      raw,
    });
  });

  return { records, rejected };
}

function inferEntryType(raw) {
  if (raw === null) return null;
  const s = String(raw).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/(receita|credito|entrada|revenue)/.test(s)) return 'revenue';
  if (/(despesa|debito|saida|pagamento|expense)/.test(s)) return 'expense';
  return null;
}

function parseQuantity(raw) {
  if (raw === null) return null;
  const v = parseAmountBR(raw);
  if (v === null || !(v > 0)) return null;
  return v;
}

module.exports = {
  INGESTION_MAX_BYTES,
  INGESTION_ALLOWED_EXTENSIONS,
  extensionOf,
  sanitizeFilename,
  sniffMismatch,
  parseAmountBR,
  parseDateBR,
  sanitizeError,
  normalizeTabularRows,
};
