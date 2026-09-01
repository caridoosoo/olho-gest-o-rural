/**
 * OLHO Gestão Rural — Domain & Input Validation Utilities
 * Scope: CPF/CNPJ Modulo 11, Brazil Bounding Box, Upload Security & NF-e XML Parser
 */

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 Megabytes
export const ALLOWED_EXTENSIONS = ['xml', 'pdf'];
export const ALLOWED_MIME_TYPES = [
  'text/xml',
  'application/xml',
  'text/plain',
  'application/pdf',
  'application/x-pdf',
  '', // Some OS/browsers report empty MIME
];

export interface FileValidationOptions {
  maxSizeBytes?: number;
  allowedExtensions?: string[];
  allowedMimeTypes?: string[];
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  ext?: string;
  size?: number;
  name?: string;
}

/**
 * Validates an uploaded File object before reading into memory.
 */
export function validateUploadFile(
  file: File | null | undefined,
  options: FileValidationOptions = {}
): FileValidationResult {
  if (!file) {
    return { valid: false, error: 'Nenhum arquivo fornecido.' };
  }

  const maxSize = options.maxSizeBytes || MAX_UPLOAD_SIZE_BYTES;
  const allowedExts = options.allowedExtensions || ALLOWED_EXTENSIONS;
  const allowedMimes = options.allowedMimeTypes || ALLOWED_MIME_TYPES;

  // File size validation
  if (typeof file.size === 'number' && file.size > maxSize) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    const limitMb = (maxSize / (1024 * 1024)).toFixed(0);
    return {
      valid: false,
      error: `Arquivo excede o limite máximo permitido de ${limitMb}MB (tamanho atual: ${sizeMb}MB).`,
    };
  }

  // Extension validation
  const fileName = String(file.name || '');
  const parts = fileName.split('.');
  if (parts.length < 2) {
    return { valid: false, error: 'Arquivo sem extensão válida. Apenas XML ou PDF são aceitos.' };
  }

  const ext = parts.pop()?.toLowerCase() || '';
  if (!allowedExts.includes(ext)) {
    return {
      valid: false,
      error: `Formato de arquivo .${ext} não suportado. Apenas arquivos XML ou PDF são aceitos.`,
    };
  }

  // MIME type validation (defense-in-depth)
  const mimeType = String(file.type || '').toLowerCase();
  if (mimeType && !allowedMimes.includes(mimeType)) {
    const isXmlMismatch = ext === 'xml' && !mimeType.includes('xml') && !mimeType.includes('text');
    const isPdfMismatch = ext === 'pdf' && !mimeType.includes('pdf');
    if (isXmlMismatch || isPdfMismatch) {
      return {
        valid: false,
        error: `Tipo MIME incompatível (${mimeType}) para a extensão .${ext}.`,
      };
    }
  }

  return {
    valid: true,
    ext,
    name: fileName,
    size: file.size,
  };
}

/**
 * Checks if a parsed XML document contains a DOMParser <parsererror> tag.
 */
export function checkXmlParserError(xmlDoc: Document | null): { hasError: boolean; errorMessage: string } {
  if (!xmlDoc) {
    return { hasError: true, errorMessage: 'Documento XML nulo ou indefinido.' };
  }

  const parserErrorNode = xmlDoc.querySelector('parsererror');
  if (parserErrorNode) {
    return {
      hasError: true,
      errorMessage: parserErrorNode.textContent?.trim() || 'Erro de sintaxe no documento XML.',
    };
  }

  return { hasError: false, errorMessage: '' };
}

export interface ParsedNFeData {
  numero: string;
  data: string;
  emitente: string;
  emitenteCnpj?: string;
  valorTotal: number;
  descricao: string;
  itens?: {
    descricao: string;
    quantidade: number;
    valorUnitario: number;
    valorTotal: number;
  }[];
}

/**
 * Safely parses Brazilian NF-e XML text, validating against parsererror and extracting fields.
 */
export function parseNFeXML(xmlText: string): ParsedNFeData {
  if (typeof xmlText !== 'string' || !xmlText.trim()) {
    throw new Error('Conteúdo do arquivo XML está vazio.');
  }

  if (typeof DOMParser === 'undefined') {
    throw new Error('DOMParser não disponível no ambiente de execução.');
  }

  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlText, 'text/xml');

  const errorCheck = checkXmlParserError(xml);
  if (errorCheck.hasError) {
    throw new Error(`Falha no processamento do XML: ${errorCheck.errorMessage}`);
  }

  const ns = 'http://www.portalfiscal.inf.br/nfe';
  const getText = (tag: string): string => {
    let el = xml.querySelector(tag);
    if (!el) {
      const byNs = xml.getElementsByTagNameNS(ns, tag);
      if (byNs && byNs.length) el = byNs[0];
    }
    return el?.textContent?.trim() || '';
  };

  const numero = getText('nNF');
  const dhEmi = getText('dhEmi') || getText('dEmi');
  const data = dhEmi ? dhEmi.substring(0, 10) : '';
  const emitente = getText('xNome');
  const emitenteCnpj = getText('CNPJ');
  const valorStr = getText('vNF');
  const valorTotal = valorStr ? parseFloat(valorStr) : 0;

  const detNodes = xml.querySelectorAll('det');
  const itens: ParsedNFeData['itens'] = [];
  const descriptions: string[] = [];

  detNodes.forEach((det) => {
    const xProd = det.querySelector('xProd')?.textContent?.trim() || '';
    const qCom = parseFloat(det.querySelector('qCom')?.textContent?.trim() || '1');
    const vUnCom = parseFloat(det.querySelector('vUnCom')?.textContent?.trim() || '0');
    const vProd = parseFloat(det.querySelector('vProd')?.textContent?.trim() || '0');
    if (xProd) {
      descriptions.push(xProd);
      itens.push({
        descricao: xProd,
        quantidade: isNaN(qCom) ? 1 : qCom,
        valorUnitario: isNaN(vUnCom) ? 0 : vUnCom,
        valorTotal: isNaN(vProd) ? 0 : vProd,
      });
    }
  });

  const descricao = descriptions.slice(0, 3).join(', ');

  if (!numero && !emitente && !valorTotal) {
    throw new Error('XML não reconhecido como NF-e brasileira válida (tags nNF, xNome ou vNF ausentes).');
  }

  return {
    numero,
    data,
    emitente,
    emitenteCnpj: emitenteCnpj || undefined,
    valorTotal: isNaN(valorTotal) ? 0 : valorTotal,
    descricao,
    itens,
  };
}

/**
 * Validates a Brazilian CPF using official Modulo 11 check-digit algorithm.
 */
export function validarCPF(cpf: string | number | null | undefined): boolean {
  if (cpf == null) return false;
  const clean = String(cpf).replace(/\D/g, '');
  if (clean.length !== 11) return false;

  // Reject sequence of identical digits (e.g. "00000000000", "11111111111", etc.)
  if (/^(\d)\1{10}$/.test(clean)) return false;

  // 1st Check Digit calculation (weights: 10 down to 2)
  let sum1 = 0;
  for (let i = 0; i < 9; i++) {
    sum1 += parseInt(clean.charAt(i), 10) * (10 - i);
  }
  const rem1 = sum1 % 11;
  const digit1 = rem1 < 2 ? 0 : 11 - rem1;
  if (digit1 !== parseInt(clean.charAt(9), 10)) return false;

  // 2nd Check Digit calculation (weights: 11 down to 2)
  let sum2 = 0;
  for (let i = 0; i < 10; i++) {
    sum2 += parseInt(clean.charAt(i), 10) * (11 - i);
  }
  const rem2 = sum2 % 11;
  const digit2 = rem2 < 2 ? 0 : 11 - rem2;
  if (digit2 !== parseInt(clean.charAt(10), 10)) return false;

  return true;
}

/**
 * Validates a Brazilian CNPJ using official Modulo 11 check-digit algorithm.
 */
export function validarCNPJ(cnpj: string | number | null | undefined): boolean {
  if (cnpj == null) return false;
  const clean = String(cnpj).replace(/\D/g, '');
  if (clean.length !== 14) return false;

  // Reject sequence of identical digits
  if (/^(\d)\1{13}$/.test(clean)) return false;

  // 1st Check Digit calculation (weights: 5,4,3,2,9,8,7,6,5,4,3,2)
  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum1 = 0;
  for (let i = 0; i < 12; i++) {
    sum1 += parseInt(clean.charAt(i), 10) * weights1[i];
  }
  const rem1 = sum1 % 11;
  const digit1 = rem1 < 2 ? 0 : 11 - rem1;
  if (digit1 !== parseInt(clean.charAt(12), 10)) return false;

  // 2nd Check Digit calculation (weights: 6,5,4,3,2,9,8,7,6,5,4,3,2)
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum2 = 0;
  for (let i = 0; i < 13; i++) {
    sum2 += parseInt(clean.charAt(i), 10) * weights2[i];
  }
  const rem2 = sum2 % 11;
  const digit2 = rem2 < 2 ? 0 : 11 - rem2;
  if (digit2 !== parseInt(clean.charAt(13), 10)) return false;

  return true;
}

/**
 * Validates either a CPF or CNPJ based on digit length (11 or 14).
 */
export function validarDocumento(doc: string | number | null | undefined): boolean {
  if (doc == null) return false;
  const clean = String(doc).replace(/\D/g, '');
  if (clean.length === 11) return validarCPF(clean);
  if (clean.length === 14) return validarCNPJ(clean);
  return false;
}

/**
 * Official Geographic Bounding Box for Brazilian Territory:
 * Latitude: [-33.75, +5.27] (From Chuí / RS to Monte Caburaí / RR)
 * Longitude: [-73.98, -34.79] (From Serra do Divisor / AC to Ponta do Seixas / PB)
 */
export const BRAZIL_GEO_BOUNDS = {
  MIN_LAT: -33.75,
  MAX_LAT: 5.27,
  MIN_LNG: -73.98,
  MAX_LNG: -34.79,
};

export interface CoordinateValidationResult {
  valid: boolean;
  error?: string;
  lat?: number;
  lng?: number;
}

/**
 * Validates if latitude and longitude coordinates fall within Brazilian territory limits.
 */
export function validarCoordenadasBR(
  lat: number | string | null | undefined,
  lng: number | string | null | undefined
): CoordinateValidationResult {
  if (lat == null || lng == null || lat === '' || lng === '') {
    return { valid: false, error: 'Coordenadas latitude e longitude são obrigatórias.' };
  }

  const numLat = typeof lat === 'number' ? lat : parseFloat(String(lat).replace(',', '.'));
  const numLng = typeof lng === 'number' ? lng : parseFloat(String(lng).replace(',', '.'));

  if (isNaN(numLat) || isNaN(numLng)) {
    return { valid: false, error: 'Coordenadas devem ser valores numéricos válidos.' };
  }

  if (numLat < BRAZIL_GEO_BOUNDS.MIN_LAT || numLat > BRAZIL_GEO_BOUNDS.MAX_LAT) {
    return {
      valid: false,
      error: `Latitude ${numLat} fora dos limites do território brasileiro [${BRAZIL_GEO_BOUNDS.MIN_LAT}, ${BRAZIL_GEO_BOUNDS.MAX_LAT}].`,
    };
  }

  if (numLng < BRAZIL_GEO_BOUNDS.MIN_LNG || numLng > BRAZIL_GEO_BOUNDS.MAX_LNG) {
    return {
      valid: false,
      error: `Longitude ${numLng} fora dos limites do território brasileiro [${BRAZIL_GEO_BOUNDS.MIN_LNG}, ${BRAZIL_GEO_BOUNDS.MAX_LNG}].`,
    };
  }

  return { valid: true, lat: numLat, lng: numLng };
}
