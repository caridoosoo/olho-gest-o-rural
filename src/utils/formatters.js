/**
 * OLHO Brazilian Formatting Utilities
 * Version: 2.0.0
 * Scope: BRL Currency, pt-BR Dates, CPF/CNPJ & Phone Masking
 */

/**
 * Formats a numeric value into Brazilian Real currency string.
 * @param {number|string|null|undefined} valor
 * @returns {string} e.g. "R$ 1.500,00"
 */
export function formatarMoeda(valor) {
  const num = typeof valor === 'number' ? valor : parseFloat(String(valor || 0).replace(',', '.'));
  const safeNum = isNaN(num) ? 0 : num;
  return safeNum.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/**
 * Formats an ISO date string ('YYYY-MM-DD') into Brazilian standard 'DD/MM/YYYY'.
 * @param {string|Date|null|undefined} dataIso
 * @returns {string} e.g. "24/08/2026"
 */
export function formatarData(dataIso) {
  if (!dataIso) return '-';
  if (dataIso instanceof Date) {
    return dataIso.toLocaleDateString('pt-BR');
  }
  const str = String(dataIso).trim();
  if (!str) return '-';
  const parts = str.split('T')[0].split('-');
  if (parts.length === 3) {
    const [ano, mes, dia] = parts;
    return `${dia.padStart(2, '0')}/${mes.padStart(2, '0')}/${ano}`;
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? '-' : d.toLocaleDateString('pt-BR');
}

/**
 * Formats a Date object or ISO string into extensive Brazilian Portuguese date.
 * @param {Date|string} [date=new Date()]
 * @returns {string} e.g. "Segunda-feira, 24 de agosto de 2026"
 */
export function formatarDataExtenso(date = new Date()) {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Formats CPF (11 digits) or CNPJ (14 digits) with standard punctuation.
 * @param {string|number|null|undefined} doc
 * @returns {string} e.g. "123.456.789-00" or "12.345.678/0001-90"
 */
export function formatarDocumento(doc) {
  if (!doc) return '';
  const digits = String(doc).replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  return digits
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}

/**
 * Formats Brazilian phone number with 8 or 9 digits and DDD.
 * @param {string|number|null|undefined} tel
 * @returns {string} e.g. "(63) 99999-9999" or "(63) 3333-3333"
 */
export function formatarTelefone(tel) {
  if (!tel) return '';
  const digits = String(tel).replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 10) {
    return digits
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d{1,4})$/, '$1-$2');
  }
  return digits
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d{1,4})$/, '$1-$2');
}

/**
 * Formats a generic decimal number in pt-BR style.
 * @param {number} num
 * @param {number} [decimals=2]
 * @returns {string}
 */
export function formatarNumero(num, decimals = 2) {
  const safe = typeof num === 'number' ? num : parseFloat(String(num || 0));
  return isNaN(safe) ? '0' : safe.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}
