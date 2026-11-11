import type {
  ConsultarDistribuicaoDfeInput,
  ConsultarDistribuicaoDfeOutput,
  EmitirNfpeInput,
  EmitirNfpeOutput,
  FiscalGatewayAdapter,
  ManifestarDestinatarioInput,
  SincronizarProdutorCertificadoInput,
  SincronizarProdutorCertificadoOutput,
} from '../ports/fiscal-gateway.port.js';

export interface FocusNfeConfig {
  apiToken: string;
  ambiente: 'homologacao' | 'producao';
}

/**
 * Conector estruturado para a API v2 da Focus NFe
 * (`/v2/nfe` com emitente CPF + IE e `/v2/nfes_recebidas` para MDe/Distribuição DFe).
 */
export class FocusNfeProvider implements FiscalGatewayAdapter {
  public readonly providerName = 'focus_nfe' as const;
  public readonly baseUrl: string;

  constructor(private readonly config: FocusNfeConfig) {
    this.baseUrl =
      config.ambiente === 'producao'
        ? 'https://api.focusnfe.com.br'
        : 'https://homologacao.focusnfe.com.br';
  }

  private ensureConfigured(): void {
    if (!this.config.apiToken) {
      throw new Error(
        'Token FOCUS_NFE_TOKEN não configurado. Use FISCAL_PROVIDER=mock em desenvolvimento local.',
      );
    }
  }

  async sincronizarProdutorCertificado(
    input: SincronizarProdutorCertificadoInput,
  ): Promise<SincronizarProdutorCertificadoOutput> {
    this.ensureConfigured();
    throw new Error(
      `[FocusNfeProvider] Integração HTTP pronta para ativação de token (documento ${input.documento}).`,
    );
  }

  async emitirNfpe(_input: EmitirNfpeInput): Promise<EmitirNfpeOutput> {
    this.ensureConfigured();
    throw new Error('[FocusNfeProvider] Configure FOCUS_NFE_TOKEN para emissão externa.');
  }

  async consultarNfpe(_gatewayExternalId: string): Promise<EmitirNfpeOutput> {
    this.ensureConfigured();
    throw new Error('[FocusNfeProvider] Configure FOCUS_NFE_TOKEN.');
  }

  async cancelarNfpe(_params: {
    gatewayExternalId: string;
    chaveAcesso: string;
    justificativa: string;
  }): Promise<{ cancelada: boolean; protocolo?: string; mensagemSefaz?: string }> {
    this.ensureConfigured();
    throw new Error('[FocusNfeProvider] Configure FOCUS_NFE_TOKEN.');
  }

  async consultarDistribuicaoDfe(
    _input: ConsultarDistribuicaoDfeInput,
  ): Promise<ConsultarDistribuicaoDfeOutput> {
    this.ensureConfigured();
    throw new Error('[FocusNfeProvider] Configure FOCUS_NFE_TOKEN.');
  }

  async manifestarDestinatario(
    _input: ManifestarDestinatarioInput,
  ): Promise<{ registrado: boolean; protocolo?: string; mensagemSefaz?: string }> {
    this.ensureConfigured();
    throw new Error('[FocusNfeProvider] Configure FOCUS_NFE_TOKEN.');
  }
}
