/**
 * Formula-Safe CSV Export Utilities for OLHO SPA
 * Mitigates CSV / Formula Injection (CWE-1236) by neutralizing formula triggers (=, +, -, @, \t, \r)
 * and providing RFC-4180 / Excel compatible CSV exports with UTF-8 BOM.
 */

// Formula trigger characters defined by OWASP CSV Injection guidelines
const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Escapes a single cell value for CSV export, neutralizing formula injection.
 * 
 * @param {*} valor - Raw value for the CSV cell
 * @returns {string} - Escaped and sanitized cell string
 */
export function escapeCsv(valor) {
  let texto = String(valor ?? '');

  // Neutralize CSV Formula Injection (DDE / Excel code execution)
  if (FORMULA_PREFIX_REGEX.test(texto)) {
    texto = "'" + texto;
  }

  // Quote the field if it contains quotes, delimiters, or line breaks
  if (texto.includes('"') || texto.includes(';') || texto.includes(',') || texto.includes('\n') || texto.includes('\r')) {
    return `"${texto.replace(/"/g, '""')}"`;
  }

  return texto;
}

/**
 * Generates an RFC-4180 compliant CSV string with UTF-8 BOM from a matrix of rows.
 * 
 * @param {Array<Array<*>>} linhas - 2D matrix of row data
 * @param {string} [delimitador=';'] - Field delimiter (default: semicolon for pt-BR Excel)
 * @returns {string} - Complete CSV content with UTF-8 BOM
 */
export function gerarConteudoCSV(linhas, delimitador = ';') {
  if (!Array.isArray(linhas)) return '\ufeff';
  const csvBody = linhas
    .map(linha => (Array.isArray(linha) ? linha.map(escapeCsv).join(delimitador) : escapeCsv(linha)))
    .join('\r\n');
  return '\ufeff' + csvBody;
}

/**
 * Initiates a browser download of a CSV file.
 * 
 * @param {string} nomeArquivo - File name to save as (e.g. "notas-fiscais-olho.csv")
 * @param {Array<Array<*>>} linhas - 2D array of rows
 * @param {string} [delimitador=';'] - Field delimiter (default ';')
 */
export function baixarCSV(nomeArquivo, linhas, delimitador = ';') {
  const csvContent = gerarConteudoCSV(linhas, delimitador);
  if (typeof Blob !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = nomeArquivo;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    }, 150);
  }
  return csvContent;
}

// Global window registration for backward compatibility
if (typeof window !== 'undefined') {
  window.OLHO_EXPORT = {
    escapeCsv,
    gerarConteudoCSV,
    baixarCSV
  };
}
