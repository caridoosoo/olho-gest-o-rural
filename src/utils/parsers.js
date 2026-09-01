/**
 * OLHO Brazilian Numeric & Input Parsers
 * Version: 2.0.0
 * Scope: pt-BR Number Parsing, Currency Extraction, Masking & Password Rules
 */

import { formatarDocumento } from './formatters.js';

/**
 * Parses a Brazilian-formatted number string (using comma as decimal separator) into a float.
 * Correctly distinguishes between Brazilian thousand dots (e.g. "1.250" -> 1250, "1.500.000" -> 1500000)
 * and decimal commas (e.g. "1.234,56" -> 1234.56, "45,50" -> 45.50).
 * 
 * @param {string|number|null|undefined} str
 * @returns {number}
 */
export function parseNumeroBR(str) {
  if (typeof str === 'number') return isNaN(str) ? 0 : str;
  if (!str) return 0;
  const cleaned = String(str).trim();
  if (!cleaned) return 0;

  // Case 1: Contains both comma and dot
  if (cleaned.includes(',') && cleaned.includes('.')) {
    const lastComma = cleaned.lastIndexOf(',');
    const lastDot = cleaned.lastIndexOf('.');
    if (lastComma > lastDot) {
      // Brazilian format (e.g. "1.234.567,89" or "1.250,00"): dots are thousand separators, comma is decimal
      const standardized = cleaned.replace(/\./g, '').replace(',', '.');
      const val = parseFloat(standardized);
      return isNaN(val) ? 0 : val;
    } else {
      // English format (e.g. "1,234,567.89"): commas are thousand separators, dot is decimal
      const standardized = cleaned.replace(/,/g, '');
      const val = parseFloat(standardized);
      return isNaN(val) ? 0 : val;
    }
  }

  // Case 2: Contains comma only (e.g. "45,50", "1250,5", "-450,25")
  if (cleaned.includes(',')) {
    const val = parseFloat(cleaned.replace(',', '.'));
    return isNaN(val) ? 0 : val;
  }

  // Case 3: Contains dot(s) only
  if (cleaned.includes('.')) {
    const dotCount = (cleaned.match(/\./g) || []).length;
    // Multiple dots (e.g. "1.500.000") are always thousand separators
    if (dotCount > 1) {
      const val = parseFloat(cleaned.replace(/\./g, ''));
      return isNaN(val) ? 0 : val;
    }
    // Single dot followed by exactly 3 digits (e.g. "1.250", "10.000", "-1.250") is a Brazilian thousand separator
    if (/^[-+]?\d+\.\d{3}$/.test(cleaned)) {
      const val = parseFloat(cleaned.replace(/\./g, ''));
      return isNaN(val) ? 0 : val;
    }
    // Otherwise standard decimal float (e.g. "45.50", "1.5", "0.25")
    const val = parseFloat(cleaned);
    return isNaN(val) ? 0 : val;
  }

  // Case 4: Plain integer or standard numeric string
  const val = parseFloat(cleaned);
  return isNaN(val) ? 0 : val;
}

/**
 * Parses a currency string in BRL format (e.g. "R$ 15.400,50", "R$ 1.250", "(R$ 50,00)", "-R$ 50,00") into float.
 * @param {string|number|null|undefined} str
 * @returns {number}
 */
export function parseMoedaBR(str) {
  if (typeof str === 'number') return isNaN(str) ? 0 : str;
  if (!str) return 0;
  const strVal = String(str).trim();
  const isNegative = strVal.includes('-') || (strVal.includes('(') && strVal.includes(')'));
  const cleaned = strVal.replace(/[^\d,.-]/g, '').trim();
  const val = Math.abs(parseNumeroBR(cleaned));
  return isNegative ? -val : val;
}

/**
 * Live mask handler for CPF/CNPJ input elements.
 * @param {HTMLInputElement|Event} inputOrEvent
 */
export function mascararDoc(inputOrEvent) {
  const input = inputOrEvent?.target ? inputOrEvent.target : inputOrEvent;
  if (!input || !('value' in input)) return;
  input.value = formatarDocumento(input.value);
}

/**
 * Validates whether a password satisfies Brazilian enterprise security policy.
 * Requirements: >= 12 characters, uppercase, lowercase, number, and special character.
 * 
 * @param {string} senha
 * @returns {boolean}
 */
export function senhaForte(senha) {
  if (typeof senha !== 'string') return false;
  return (
    senha.length >= 12 &&
    /[a-z]/.test(senha) &&
    /[A-Z]/.test(senha) &&
    /\d/.test(senha) &&
    /[^A-Za-z0-9]/.test(senha)
  );
}

/**
 * Normalizes text for search indexing (lowercase and removes diacritics).
 * @param {string} str
 * @returns {string}
 */
export function normalizarTexto(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
