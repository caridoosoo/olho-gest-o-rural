import type {
  AmbienteSefaz,
  RegimeFunrural,
  StatusManifestacaoDfe,
  StatusSefazDocumento,
} from '@olho/shared';

export type FiscalProviderName = 'mock' | 'nuvem_fiscal' | 'focus_nfe';

export interface SincronizarProdutorCertificadoInput {
  tenantId: string;
  inscricaoFiscalId: string;
  tipoDocumento: 'CPF' | 'CNPJ';
  documento: string;
  inscricaoEstadual: string;
  nomeRazaoSocial: string;
  uf: string;
  municipioCodigoIbge?: string;
  ambiente: AmbienteSefaz;
  certificadoPfxBase64: string;
  senhaCertificado: string;
}

export interface SincronizarProdutorCertificadoOutput {
  provider: FiscalProviderName;
  gatewayExternalId: string;
  certificadoValidoAte?: string;
}

export interface ItemEmissaoNfpeInput {
  numeroItem: number;
  codigoProduto: string;
  descricao: string;
  ncm: string;
  cfop: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
}

export interface EmitirNfpeInput {
  inscricaoFiscalExternalId?: string;
  ambiente: AmbienteSefaz;
  naturezaOperacao: string;
  serie: number;
  numeroNota: number;
  emitente: {
    tipoDocumento: 'CPF' | 'CNPJ';
    documento: string;
    inscricaoEstadual: string;
    nomeRazaoSocial: string;
    uf: string;
  };
  destinatario: {
    tipoDocumento: 'CPF' | 'CNPJ';
    documento: string;
    inscricaoEstadual?: string;
    nomeRazaoSocial: string;
    uf: string;
  };
  regimeFunrural: RegimeFunrural;
  numeroGta?: string;
  itens: ItemEmissaoNfpeInput[];
  informacoesComplementares?: string;
}

export interface EmitirNfpeOutput {
  provider: FiscalProviderName;
  gatewayExternalId: string;
  statusSefaz: StatusSefazDocumento;
  chaveAcesso?: string;
  protocoloAutorizacao?: string;
  xmlAutorizado?: string;
  danfePdfUrl?: string;
  mensagemSefaz?: string;
}

export interface ConsultarDistribuicaoDfeInput {
  ambiente: AmbienteSefaz;
  documentoInteressado: string;
  ufAutor: string;
  ultimoNsu: string;
}

export interface DocumentoDistribuicaoDfeItem {
  nsu: string;
  schema: 'resNFe' | 'procNFe' | 'resEvento' | 'procEventoNFe';
  chaveAcesso: string;
  emitenteDocumento?: string;
  emitenteNome?: string;
  valorTotal?: number;
  dataEmissao?: string;
  xmlConteudo?: string;
}

export interface ConsultarDistribuicaoDfeOutput {
  cStat: string;
  xMotivo: string;
  ultimoNsu: string;
  maxNsu: string;
  documentos: DocumentoDistribuicaoDfeItem[];
}

export interface ManifestarDestinatarioInput {
  ambiente: AmbienteSefaz;
  documentoInteressado: string;
  chaveAcesso: string;
  tipoManifestacao: Exclude<StatusManifestacaoDfe, 'sem_manifestacao'>;
  justificativa?: string;
}

export interface FiscalGatewayAdapter {
  readonly providerName: FiscalProviderName;

  sincronizarProdutorCertificado(
    input: SincronizarProdutorCertificadoInput,
  ): Promise<SincronizarProdutorCertificadoOutput>;

  emitirNfpe(input: EmitirNfpeInput): Promise<EmitirNfpeOutput>;

  consultarNfpe(gatewayExternalId: string): Promise<EmitirNfpeOutput>;

  cancelarNfpe(params: {
    gatewayExternalId: string;
    chaveAcesso: string;
    justificativa: string;
  }): Promise<{ cancelada: boolean; protocolo?: string; mensagemSefaz?: string }>;

  consultarDistribuicaoDfe(
    input: ConsultarDistribuicaoDfeInput,
  ): Promise<ConsultarDistribuicaoDfeOutput>;

  manifestarDestinatario(
    input: ManifestarDestinatarioInput,
  ): Promise<{ registrado: boolean; protocolo?: string; mensagemSefaz?: string }>;
}

/**
 * Trava obrigatória da NT 2014.002 da SEFAZ para Distribuição DFe:
 * - Se `cStat === '656'` (Consumo Indevido) ou `ultimoNsu === maxNsu` (sem novas notas na fila),
 *   o conector DEVE aguardar no mínimo 60 minutos antes da próxima consulta para não bloquear o A1.
 * - Caso ainda existam lotes pendentes (`ultimoNsu < maxNsu` e `cStat === '138'`), permite nova página em 5s.
 */
export function calcularJanelaSegurancaSefazDfe(params: {
  cStat: string;
  ultimoNsu: string;
  maxNsu: string;
  agora?: Date;
}): {
  aguardarMinutos: number;
  proximaConsultaPermitidaEm: string;
  statusConectorSugerido: 'ativo' | 'aguardando_janela_sefaz';
} {
  const baseMs = (params.agora ?? new Date()).getTime();
  const nsuIgual = params.ultimoNsu.padStart(15, '0') >= params.maxNsu.padStart(15, '0');

  if (params.cStat === '656' || params.cStat === '137' || nsuIgual) {
    const esperaMin = 65; // 60 min exigidos pela SEFAZ + 5 min de margem contra clock skew
    return {
      aguardarMinutos: esperaMin,
      proximaConsultaPermitidaEm: new Date(baseMs + esperaMin * 60_000).toISOString(),
      statusConectorSugerido: params.cStat === '656' ? 'aguardando_janela_sefaz' : 'ativo',
    };
  }

  return {
    aguardarMinutos: 0,
    proximaConsultaPermitidaEm: new Date(baseMs + 5_000).toISOString(),
    statusConectorSugerido: 'ativo',
  };
}
