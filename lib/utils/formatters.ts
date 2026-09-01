/**
 * OLHO Gestão Rural — Brazilian Localization & Formatting Utilities
 * Scope: BRL Currency, pt-BR Dates, CPF/CNPJ, Phone Masking, Agro Units
 */

/**
 * Formats a numeric value into Brazilian Real (BRL) currency string.
 * e.g. 1500 -> "R$ 1.500,00"
 */
export function formatarMoeda(valor: number | string | null | undefined): string {
  if (valor == null || valor === '') return 'R$ 0,00';
  const num =
    typeof valor === 'number'
      ? valor
      : parseFloat(String(valor).replace(/\./g, '').replace(',', '.'));
  const safeNum = isNaN(num) ? 0 : num;
  return safeNum.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Formats an ISO date string ('YYYY-MM-DD' or ISO timestamp) into Brazilian standard 'DD/MM/YYYY'.
 * e.g. "2026-08-24" -> "24/08/2026"
 */
export function formatarData(dataIso: string | Date | null | undefined): string {
  if (!dataIso) return '-';
  if (dataIso instanceof Date) {
    if (isNaN(dataIso.getTime())) return '-';
    return dataIso.toLocaleDateString('pt-BR');
  }
  const str = String(dataIso).trim();
  if (!str) return '-';
  const datePart = str.split('T')[0];
  const parts = datePart.split('-');
  if (parts.length === 3) {
    const [ano, mes, dia] = parts;
    if (ano.length === 4 && mes.length <= 2 && dia.length <= 2) {
      return `${dia.padStart(2, '0')}/${mes.padStart(2, '0')}/${ano}`;
    }
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? '-' : d.toLocaleDateString('pt-BR');
}

/**
 * Formats a Date object or ISO string into extensive Brazilian Portuguese date.
 * e.g. "Segunda-feira, 24 de agosto de 2026"
 */
export function formatarDataExtenso(date: Date | string = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Formats CPF (11 digits) or CNPJ (14 digits) with standard Brazilian punctuation.
 * e.g. "12345678900" -> "123.456.789-00"
 * e.g. "12345678000190" -> "12.345.678/0001-90"
 */
export function formatarDocumento(doc: string | number | null | undefined): string {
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
 * e.g. "63999999999" -> "(63) 99999-9999"
 * e.g. "6333333333" -> "(63) 3333-3333"
 */
export function formatarTelefone(tel: string | number | null | undefined): string {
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
 * e.g. 1250.5 -> "1.250,50"
 */
export function formatarNumero(num: number | string | null | undefined, decimals = 2): string {
  if (num == null || num === '') return '0';
  const safe = typeof num === 'number' ? num : parseFloat(String(num).replace(/\./g, '').replace(',', '.'));
  return isNaN(safe)
    ? '0'
    : safe.toLocaleString('pt-BR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
}

/**
 * Formats area in hectares with pt-BR suffix.
 * e.g. 1500.5 -> "1.500,5 ha"
 */
export function formatarHectares(hectares: number | null | undefined): string {
  if (hectares == null || isNaN(hectares)) return '0 ha';
  return `${formatarNumero(hectares, 1)} ha`;
}

/**
 * Formats animal weight in kilograms with pt-BR suffix.
 * e.g. 450.25 -> "450,2 kg"
 */
export function formatarKg(pesoKg: number | null | undefined): string {
  if (pesoKg == null || isNaN(pesoKg)) return '0 kg';
  return `${formatarNumero(pesoKg, 1)} kg`;
}
