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

export interface NuvemFiscalConfig {
  clientId: string;
  clientSecret: string;
  baseUrl?: string;
  authUrl?: string;
}

const ALLOWED_NUVEM_FISCAL_HOSTS = new Set([
  'api.nuvemfiscal.com.br',
  'api.sandbox.nuvemfiscal.com.br',
  'auth.nuvemfiscal.com.br',
]);

function assertAllowedHttpsUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' || !ALLOWED_NUVEM_FISCAL_HOSTS.has(parsed.hostname)) {
    throw new Error(`Host não autorizado para NuvemFiscalProvider: ${parsed.hostname}`);
  }
  return parsed;
}

/**
 * Adaptador Primário Oficial para a API REST da Nuvem Fiscal
 * (Produtor Rural PF `CPF + IE`, NFP-e Modelo 55, Certificado A1 `.pfx` e Distribuição DFe).
 */
export class NuvemFiscalProvider implements FiscalGatewayAdapter {
  public readonly providerName = 'nuvem_fiscal' as const;
  private readonly baseUrl: URL;
  private readonly authUrl: URL;
  private cachedAccessToken: { token: string; expiresAtMs: number } | null = null;

  constructor(private readonly config: NuvemFiscalConfig) {
    this.baseUrl = assertAllowedHttpsUrl(config.baseUrl ?? 'https://api.nuvemfiscal.com.br');
    this.authUrl = assertAllowedHttpsUrl(
      config.authUrl ?? 'https://auth.nuvemfiscal.com.br/oauth/token',
    );
  }

  private ensureConfigured(): void {
    if (!this.config.clientId || !this.config.clientSecret) {
      throw new Error(
        'Credenciais NUVEM_FISCAL_CLIENT_ID / NUVEM_FISCAL_CLIENT_SECRET não configuradas.',
      );
    }
  }

  private async getAccessToken(): Promise<string> {
    this.ensureConfigured();
    if (this.cachedAccessToken && Date.now() < this.cachedAccessToken.expiresAtMs - 30_000) {
      return this.cachedAccessToken.token;
    }

    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      scope: 'empresa cep cnpj nfe distribuicao-nfe',
    });

    const res = await fetch(this.authUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      redirect: 'error',
    });

    if (!res.ok) {
      throw new Error(`Falha de autenticação OAuth2 na Nuvem Fiscal (HTTP ${res.status}).`);
    }

    const data = (await res.json()) as { access_token: string; expires_in?: number };
    this.cachedAccessToken = {
      token: data.access_token,
      expiresAtMs: Date.now() + (data.expires_in ?? 3600) * 1000,
    };
    return data.access_token;
  }

  private async requestNuvemFiscal<T>(path: string, init: RequestInit): Promise<T> {
    const token = await this.getAccessToken();
    const target = new URL(path, this.baseUrl);
    if (!ALLOWED_NUVEM_FISCAL_HOSTS.has(target.hostname)) {
      throw new Error('Host de destino inválido na Nuvem Fiscal.');
    }

    const res = await fetch(target, {
      ...init,
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(init.headers ?? {}),
      },
    });

    if (!res.ok) {
      throw new Error(`Erro na chamada Nuvem Fiscal ${path} (HTTP ${res.status}).`);
    }
    return (await res.json()) as T;
  }

  async sincronizarProdutorCertificado(
    input: SincronizarProdutorCertificadoInput,
  ): Promise<SincronizarProdutorCertificadoOutput> {
    const doc = encodeURIComponent(input.documento.replace(/\D/g, ''));
    const certResp = await this.requestNuvemFiscal<{ serial_number?: string; not_after?: string }>(
      `/empresas/${doc}/certificado`,
      {
        method: 'PUT',
        body: JSON.stringify({
          certificado: input.certificadoPfxBase64,
          password: input.senhaCertificado,
        }),
      },
    );

    return {
      provider: 'nuvem_fiscal',
      gatewayExternalId: `nuvemfiscal-${doc}`,
      certificadoValidoAte: certResp.not_after,
    };
  }

  async emitirNfpe(input: EmitirNfpeInput): Promise<EmitirNfpeOutput> {
    const created = await this.requestNuvemFiscal<{
      id: string;
      status?: string;
      chave?: string;
      autorizacao?: { numero_protocolo?: string; motivo_status?: string };
    }>('/nfe', {
      method: 'POST',
      body: JSON.stringify({
        ambiente: input.ambiente,
        infNFe: {
          ide: {
            natOp: input.naturezaOperacao,
            serie: input.serie,
            nNF: input.numeroNota,
          },
          emit: {
            CPF: input.emitente.tipoDocumento === 'CPF' ? input.emitente.documento : undefined,
            CNPJ: input.emitente.tipoDocumento === 'CNPJ' ? input.emitente.documento : undefined,
            xNome: input.emitente.nomeRazaoSocial,
            IE: input.emitente.inscricaoEstadual,
          },
          dest: {
            CPF:
              input.destinatario.tipoDocumento === 'CPF'
                ? input.destinatario.documento
                : undefined,
            CNPJ:
              input.destinatario.tipoDocumento === 'CNPJ'
                ? input.destinatario.documento
                : undefined,
            xNome: input.destinatario.nomeRazaoSocial,
          },
        },
      }),
    });

    return {
      provider: 'nuvem_fiscal',
      gatewayExternalId: created.id,
      statusSefaz: created.status === 'autorizado' ? 'autorizada' : 'em_processamento',
      chaveAcesso: created.chave,
      protocoloAutorizacao: created.autorizacao?.numero_protocolo,
      mensagemSefaz: created.autorizacao?.motivo_status,
    };
  }

  async consultarNfpe(gatewayExternalId: string): Promise<EmitirNfpeOutput> {
    const found = await this.requestNuvemFiscal<{
      id: string;
      status?: string;
      chave?: string;
      autorizacao?: { numero_protocolo?: string; motivo_status?: string };
    }>(`/nfe/${encodeURIComponent(gatewayExternalId)}`, { method: 'GET' });

    return {
      provider: 'nuvem_fiscal',
      gatewayExternalId: found.id,
      statusSefaz: found.status === 'autorizado' ? 'autorizada' : 'em_processamento',
      chaveAcesso: found.chave,
      protocoloAutorizacao: found.autorizacao?.numero_protocolo,
      mensagemSefaz: found.autorizacao?.motivo_status,
    };
  }

  async cancelarNfpe(params: {
    gatewayExternalId: string;
    chaveAcesso: string;
    justificativa: string;
  }): Promise<{ cancelada: boolean; protocolo?: string; mensagemSefaz?: string }> {
    const res = await this.requestNuvemFiscal<{
      status?: string;
      numero_protocolo?: string;
      motivo_status?: string;
    }>(`/nfe/${encodeURIComponent(params.gatewayExternalId)}/cancelamento`, {
      method: 'POST',
      body: JSON.stringify({ justificativa: params.justificativa }),
    });

    return {
      cancelada: res.status === 'registrado' || res.status === 'homologado',
      protocolo: res.numero_protocolo,
      mensagemSefaz: res.motivo_status,
    };
  }

  async consultarDistribuicaoDfe(
    input: ConsultarDistribuicaoDfeInput,
  ): Promise<ConsultarDistribuicaoDfeOutput> {
    const data = await this.requestNuvemFiscal<{
      codigo_status?: number;
      motivo_status?: string;
      ultimo_nsu?: number;
      max_nsu?: number;
      documentos?: Array<{
        nsu?: number;
        schema?: 'resNFe' | 'procNFe' | 'resEvento' | 'procEventoNFe';
        chave_acesso?: string;
        cpf_cnpj_emitente?: string;
        nome_emitente?: string;
        valor_nfe?: number;
        data_emissao?: string;
        xml?: string;
      }>;
    }>('/distribuicao-nfe/consultas', {
      method: 'POST',
      body: JSON.stringify({
        cpf_cnpj: input.documentoInteressado.replace(/\D/g, ''),
        ambiente: input.ambiente,
        tipo_consulta: 'dist-nsu',
        dist_nsu: Number(input.ultimoNsu.replace(/\D/g, '') || '0'),
      }),
    });

    return {
      cStat: String(data.codigo_status ?? '137'),
      xMotivo: data.motivo_status ?? 'Consulta Distribuição DFe Nuvem Fiscal concluída',
      ultimoNsu: String(data.ultimo_nsu ?? 0).padStart(15, '0'),
      maxNsu: String(data.max_nsu ?? 0).padStart(15, '0'),
      documentos: (data.documentos ?? []).map((doc) => ({
        nsu: String(doc.nsu ?? 0).padStart(15, '0'),
        schema: doc.schema ?? 'resNFe',
        chaveAcesso: doc.chave_acesso ?? '',
        emitenteDocumento: doc.cpf_cnpj_emitente,
        emitenteNome: doc.nome_emitente,
        valorTotal: doc.valor_nfe,
        dataEmissao: doc.data_emissao,
        xmlConteudo: doc.xml,
      })),
    };
  }

  async manifestarDestinatario(
    input: ManifestarDestinatarioInput,
  ): Promise<{ registrado: boolean; protocolo?: string; mensagemSefaz?: string }> {
    const res = await this.requestNuvemFiscal<{
      status?: string;
      numero_protocolo?: string;
      motivo_status?: string;
    }>('/distribuicao-nfe/manifestacoes', {
      method: 'POST',
      body: JSON.stringify({
        cpf_cnpj: input.documentoInteressado.replace(/\D/g, ''),
        ambiente: input.ambiente,
        chave_acesso: input.chaveAcesso,
        tipo_evento: input.tipoManifestacao,
        justificativa: input.justificativa,
      }),
    });

    return {
      registrado: res.status === 'registrado',
      protocolo: res.numero_protocolo,
      mensagemSefaz: res.motivo_status,
    };
  }
}
