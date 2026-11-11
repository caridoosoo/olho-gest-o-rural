import {
  type AuthLoginSenhaInput,
  type AuthVerificarOtpInput,
  type BancoRuralHomologado,
  type CapturaMultimodalInput,
  type ConciliarLoteInput,
  type ConsumoEstoqueCampoInput,
  type ContratoProducaoBarterCreateInput,
  type CriarSessaoContadorDemoInput,
  type EmitirNfpeRapidaInput,
  type ExportarLcdprQueryInput,
  type ImportarExtratoInput,
  type LancamentoFinanceiroCreateInput,
  type MovimentacaoRebanhoCreateInput,
  type NotaConfirmar1ToqueInput,
  type OfflineMutationEnvelope,
  OfflineMutationEnvelopeSchema,
  type OnboardingCreateInput,
  type ParcelaBaixarInput,
  type PropriedadeUpdateConfigInput,
  type SincronizarAdapecInput,
  type SincronizarSefazDfeInput,
  type StatusContratoBarter,
  type StatusTriagemDocumento,
  type UploadCertificadoA1Input,
} from '@olho/shared';

export interface OlhoApiClientConfig {
  baseUrl: string;
  getAccessToken?: () => Promise<string | null> | string | null;
}

/**
 * Monta um envelope idempotente com `clientMutationId` (UUID v4 gerado no dispositivo)
 * para ser persistido no IndexedDB (Dexie.js no PWA) ou SQLite (no futuro app Expo)
 * antes do envio à API quando o produtor estiver sem sinal na fazenda.
 */
export function createOfflineMutationEnvelope(params: {
  propriedadeId: string;
  operacao: OfflineMutationEnvelope['operacao'];
  payload: Record<string, unknown>;
  clientMutationId?: string;
}): OfflineMutationEnvelope {
  return OfflineMutationEnvelopeSchema.parse({
    clientMutationId: params.clientMutationId ?? globalThis.crypto.randomUUID(),
    propriedadeId: params.propriedadeId,
    operacao: params.operacao,
    criadoEmDispositivo: new Date().toISOString(),
    payload: params.payload,
  });
}

export class OlhoApiClient {
  private readonly baseUrl: string;

  constructor(private readonly config: OlhoApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
  }

  private async requestJson<T>(
    path: string,
    init: { method: string; body?: unknown },
  ): Promise<T> {
    const token = await this.config.getAccessToken?.();
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: init.method,
      headers: {
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as {
        code?: string;
        message?: string;
      };
      throw new Error(errBody.message ?? `Erro na API OLHO (HTTP ${res.status})`);
    }
    return (await res.json()) as T;
  }

  executarOnboarding<T = unknown>(input: OnboardingCreateInput): Promise<T> {
    return this.requestJson<T>('/v1/onboarding', { method: 'POST', body: input });
  }

  criarSessaoDevLocal(input?: { nomeProdutor?: string; email?: string }): Promise<{
    accessToken: string;
    usuarioId: string;
    storageMode: 'in_memory_fallback';
  }> {
    return this.requestJson('/v1/auth/dev-session', {
      method: 'POST',
      body: input ?? { nomeProdutor: 'Produtor Rural OLHO', email: 'produtor@olho.agro' },
    });
  }

  atualizarConfiguracoesPropriedade<T = unknown>(
    propriedadeId: string,
    input: PropriedadeUpdateConfigInput,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/configuracoes`,
      { method: 'PATCH', body: input },
    );
  }

  listarCentrosOperacionais<T = unknown>(propriedadeId: string): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/centros`,
      { method: 'GET' },
    );
  }

  listarLancamentosRecentes<T = unknown>(propriedadeId: string): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/lancamentos`,
      { method: 'GET' },
    );
  }

  listarEstoque<T = unknown>(propriedadeId: string): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/estoque`,
      { method: 'GET' },
    );
  }

  simularChegadaNotaEmail<T = unknown>(
    propriedadeId: string,
    tipoExemplo: 'vacina_manejo' | 'semente_lavoura' | 'herbicida_pasto' | 'peca_trator' = 'vacina_manejo',
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/notas/simular-chegada-email`,
      { method: 'POST', body: { tipoExemplo } },
    );
  }

  listarPropriedades<T = unknown>(): Promise<T> {
    return this.requestJson<T>('/v1/propriedades', { method: 'GET' });
  }

  limparDemonstracao<T = unknown>(propriedadeId: string): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/limpar-demonstracao`,
      { method: 'DELETE' },
    );
  }

  listarNotas<T = unknown>(
    propriedadeId: string,
    statusTriagem?: StatusTriagemDocumento,
  ): Promise<T> {
    const qs = statusTriagem ? `?statusTriagem=${encodeURIComponent(statusTriagem)}` : '';
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/notas${qs}`,
      { method: 'GET' },
    );
  }

  confirmarNota1Toque<T = unknown>(
    documentoFiscalId: string,
    input: NotaConfirmar1ToqueInput = { marcarPrimeiraParcelaPaga: false },
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/notas/${encodeURIComponent(documentoFiscalId)}/confirmar-1-toque`,
      { method: 'POST', body: input },
    );
  }

  criarLancamento<T = unknown>(input: LancamentoFinanceiroCreateInput): Promise<T> {
    return this.requestJson<T>('/v1/lancamentos', { method: 'POST', body: input });
  }

  baixarParcela<T = unknown>(parcelaId: string, input: ParcelaBaixarInput): Promise<T> {
    return this.requestJson<T>(
      `/v1/parcelas/${encodeURIComponent(parcelaId)}/baixar`,
      { method: 'POST', body: input },
    );
  }

  obterResumoCaixa<T = unknown>(propriedadeId: string): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/resumo-caixa`,
      { method: 'GET' },
    );
  }

  syncOfflineBatch(mutations: OfflineMutationEnvelope[]): Promise<{
    processedCount: number;
    results: Array<{
      clientMutationId: string;
      status: 'applied' | 'duplicate_ignored' | 'error';
      entidadeId?: string;
      errorCode?: string;
    }>;
  }> {
    return this.requestJson('/v1/sync/mutations', {
      method: 'POST',
      body: { mutations },
    });
  }

  solicitarOtp(identificador: string): Promise<{
    desafioEnviado: boolean;
    expiraEmSegundos: number;
    storageMode: 'supabase' | 'in_memory_fallback';
    devOtpPreview?: string;
  }> {
    return this.requestJson('/v1/auth/otp/solicitar', {
      method: 'POST',
      body: { identificador },
    });
  }

  verificarOtp(input: AuthVerificarOtpInput): Promise<{
    accessToken: string;
    usuarioId: string;
    identificador: string;
    storageMode: 'supabase' | 'in_memory_fallback';
  }> {
    return this.requestJson('/v1/auth/otp/verificar', {
      method: 'POST',
      body: input,
    });
  }

  loginComSenha(input: AuthLoginSenhaInput): Promise<{
    accessToken: string;
    usuarioId: string;
    novoCadastro: boolean;
    storageMode: 'supabase' | 'in_memory_fallback';
  }> {
    return this.requestJson('/v1/auth/login-senha', {
      method: 'POST',
      body: input,
    });
  }

  obterEspelhoRebanho<T = unknown>(propriedadeId: string): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/rebanho/espelho`,
      { method: 'GET' },
    );
  }

  movimentarRebanho<T = unknown>(
    propriedadeId: string,
    input: Omit<MovimentacaoRebanhoCreateInput, 'propriedadeId'>,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/rebanho/movimentar`,
      { method: 'POST', body: input },
    );
  }

  sincronizarFichaAdapec<T = unknown>(
    propriedadeId: string,
    input: SincronizarAdapecInput = {},
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/rebanho/sincronizar-adapec`,
      { method: 'POST', body: input },
    );
  }

  emitirNfpeRapida<T = unknown>(
    propriedadeId: string,
    input: EmitirNfpeRapidaInput,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/notas/emitir-nfpe`,
      { method: 'POST', body: input },
    );
  }

  exportarLcdprTxt<T = unknown>(
    propriedadeId: string,
    query?: Partial<ExportarLcdprQueryInput>,
  ): Promise<T> {
    const params = new URLSearchParams();
    if (query?.ano) params.set('ano', String(query.ano));
    if (query?.cpfCnpjTitular) params.set('cpfCnpjTitular', query.cpfCnpjTitular);
    if (query?.nomeTitular) params.set('nomeTitular', query.nomeTitular);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/lcdpr/exportar${qs}`,
      { method: 'GET' },
    );
  }

  criarSessaoContadorDemo(
    propriedadeId: string,
    input?: Partial<CriarSessaoContadorDemoInput>,
  ): Promise<{
    accessToken: string;
    usuarioId: string;
    papel: 'contador';
    propriedadeId: string;
    nomeContador: string;
    emailContador: string;
  }> {
    return this.requestJson(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/contador/sessao-demo`,
      {
        method: 'POST',
        body: {
          nomeContador: input?.nomeContador ?? 'Contabilidade Agro Audit',
          emailContador: input?.emailContador ?? 'contador@escritoriorural.com.br',
        },
      },
    );
  }

  vincularWhatsapp(telefoneWhatsapp: string): Promise<{
    usuarioId: string;
    telefoneWhatsapp: string;
  }> {
    return this.requestJson('/v1/perfil/vincular-whatsapp', {
      method: 'POST',
      body: { telefoneWhatsapp },
    });
  }

  capturarMultimodal<T = unknown>(
    propriedadeId: string,
    input: CapturaMultimodalInput,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/captura-multimodal`,
      { method: 'POST', body: input },
    );
  }

  obterCustosOperacionais<T = unknown>(propriedadeId: string): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/custos-operacionais`,
      { method: 'GET' },
    );
  }

  consumirEstoqueCampo<T = unknown>(
    propriedadeId: string,
    input: ConsumoEstoqueCampoInput,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/estoque/consumir`,
      { method: 'POST', body: input },
    );
  }

  obterStatusFiscal<T = unknown>(propriedadeId: string): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/fiscal/status`,
      { method: 'GET' },
    );
  }

  enviarCertificadoA1<T = unknown>(
    propriedadeId: string,
    input: UploadCertificadoA1Input,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/fiscal/certificado-a1`,
      { method: 'POST', body: input },
    );
  }

  gerarPfxDemo(
    propriedadeId: string,
    input?: { documentoTitular?: string; nomeRazaoSocial?: string },
  ): Promise<{ certificadoPfxBase64: string }> {
    return this.requestJson(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/fiscal/gerar-pfx-demo`,
      { method: 'POST', body: input ?? {} },
    );
  }

  sincronizarSefazDfe<T = unknown>(
    propriedadeId: string,
    input: SincronizarSefazDfeInput = {},
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/fiscal/sefaz-dfe/sincronizar`,
      { method: 'POST', body: input },
    );
  }

  gerarExtratoOfxExemplo(
    propriedadeId: string,
    contaCaixaId: string,
    banco: BancoRuralHomologado = 'sicredi',
  ): Promise<{ banco: BancoRuralHomologado; conteudoOfx: string }> {
    return this.requestJson(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/contas/${encodeURIComponent(contaCaixaId)}/extratos/gerar-exemplo`,
      { method: 'POST', body: { banco } },
    );
  }

  importarExtratoBancario<T = unknown>(
    propriedadeId: string,
    contaCaixaId: string,
    input: ImportarExtratoInput,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/contas/${encodeURIComponent(contaCaixaId)}/extratos/importar`,
      { method: 'POST', body: input },
    );
  }

  listarPendenciasConciliacao<T = unknown>(
    propriedadeId: string,
    contaCaixaId: string,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/contas/${encodeURIComponent(contaCaixaId)}/conciliacao`,
      { method: 'GET' },
    );
  }

  confirmarConciliacaoLote<T = unknown>(
    propriedadeId: string,
    input: ConciliarLoteInput,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/conciliacao/confirmar-lote`,
      { method: 'POST', body: input },
    );
  }

  listarContratosBarter<T = unknown>(propriedadeId: string): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/contratos-barter`,
      { method: 'GET' },
    );
  }

  criarContratoBarter<T = unknown>(
    propriedadeId: string,
    input: Omit<ContratoProducaoBarterCreateInput, 'propriedadeId'>,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/contratos-barter`,
      { method: 'POST', body: input },
    );
  }

  atualizarStatusContratoBarter<T = unknown>(
    propriedadeId: string,
    contratoId: string,
    status: StatusContratoBarter,
  ): Promise<T> {
    return this.requestJson<T>(
      `/v1/propriedades/${encodeURIComponent(propriedadeId)}/contratos-barter/${encodeURIComponent(contratoId)}/status`,
      { method: 'PATCH', body: { status } },
    );
  }
}
