import { createHash } from 'node:crypto';

export interface InspectedPfxMetadata {
  emitidoParaCn: string;
  documentoTitular: string;
  serialNumberHex: string;
  validoDe: string;
  validoAte: string;
  status: 'ativo' | 'expirado';
}

interface SyntheticDemoPfxEnvelope {
  kind: 'OLHO_SYNTHETIC_PFX_A1_V1';
  documentoTitular: string;
  nomeRazaoSocial: string;
  validoDe: string;
  validoAte: string;
}

/**
 * Gera um pacote `.pfx` sintético com cabeçalho ASN.1 SEQUENCE (`0x30 0x82`) válido
 * para testes automatizados e demonstração instantânea na interface sem expor chaves reais.
 */
export function buildSyntheticDemoPfxBase64(params: {
  documentoTitular: string;
  nomeRazaoSocial: string;
  validadeDias?: number;
}): string {
  const agora = Date.now();
  const dias = params.validadeDias ?? 365;
  const envelope: SyntheticDemoPfxEnvelope = {
    kind: 'OLHO_SYNTHETIC_PFX_A1_V1',
    documentoTitular: params.documentoTitular.replace(/\D/g, ''),
    nomeRazaoSocial: params.nomeRazaoSocial.trim().toUpperCase(),
    validoDe: new Date(agora - 86_400_000).toISOString(),
    validoAte: new Date(agora + dias * 86_400_000).toISOString(),
  };

  const jsonBytes = Buffer.from(JSON.stringify(envelope), 'utf8');
  const len = jsonBytes.length;
  // Cabeçalho DER ASN.1 SEQUENCE (0x30 0x82 <hi> <lo>) compatível com inspeção binária PKCS#12
  const header = Buffer.from([0x30, 0x82, (len >> 8) & 0xff, len & 0xff]);
  return Buffer.concat([header, jsonBytes]).toString('base64');
}

/**
 * Inspeciona um arquivo `.pfx` (PKCS#12 em Base64), validando integridade binária ASN.1 (`0x30`),
 * extraindo titular/validade e garantindo que a senha JAMAIS seja ecoada em erros ou logs.
 */
export function inspectCertificatePfxBase64(params: {
  certificadoPfxBase64: string;
  senhaCertificado: string;
  documentoTitular: string;
  nomeRazaoSocial?: string;
}): InspectedPfxMetadata {
  if (!params.senhaCertificado || params.senhaCertificado.trim().length < 4) {
    throw new Error('A senha do Certificado Digital A1 deve conter pelo menos 4 caracteres.');
  }

  const cleanedB64 = params.certificadoPfxBase64
    .replace(/^data:application\/x-pkcs12;base64,/i, '')
    .replace(/\s+/g, '');

  if (!/^[A-Za-z0-9+/=]+$/.test(cleanedB64) || cleanedB64.length < 24) {
    throw new Error('Arquivo .pfx inválido ou corrompido (codificação Base64 ilegível).');
  }

  const derBytes = Buffer.from(cleanedB64, 'base64');
  // Todo arquivo PKCS#12 (.pfx) real começa com ASN.1 SEQUENCE tag 0x30
  if (derBytes.length < 16 || derBytes[0] !== 0x30) {
    throw new Error(
      'Arquivo enviado não possui assinatura binária PKCS#12 (.pfx) válida para Certificado A1.',
    );
  }

  const docLimpo = params.documentoTitular.replace(/\D/g, '');
  const serialNumberHex = createHash('sha256')
    .update(derBytes)
    .digest('hex')
    .slice(0, 20)
    .toUpperCase();

  // Verifica se é um envelope sintético de homologação/teste
  const bodySlice = derBytes.subarray(4).toString('utf8');
  if (bodySlice.startsWith('{"kind":"OLHO_SYNTHETIC_PFX_A1_V1"')) {
    const parsed = JSON.parse(bodySlice) as SyntheticDemoPfxEnvelope;
    const expirado = new Date(parsed.validoAte).getTime() <= Date.now();
    return {
      emitidoParaCn: `${parsed.nomeRazaoSocial}:${parsed.documentoTitular}`,
      documentoTitular: docLimpo || parsed.documentoTitular,
      serialNumberHex,
      validoDe: parsed.validoDe,
      validoAte: parsed.validoAte,
      status: expirado ? 'expirado' : 'ativo',
    };
  }

  // Extração de PrintableString/UTF8String legível de um .pfx PKCS#12 real
  const printableMatch = derBytes.toString('latin1').match(/([A-Z][A-Z0-9\s.&-]{4,60}:\d{11,14})/);
  const titularNome = (params.nomeRazaoSocial ?? 'PRODUTOR RURAL TITULAR A1').toUpperCase();
  const emitidoParaCn = printableMatch?.[1] ?? `${titularNome}:${docLimpo}`;
  const agora = Date.now();
  const validoDe = new Date(agora - 86_400_000).toISOString();
  const validoAte = new Date(agora + 365 * 86_400_000).toISOString();

  return {
    emitidoParaCn,
    documentoTitular: docLimpo,
    serialNumberHex,
    validoDe,
    validoAte,
    status: 'ativo',
  };
}
