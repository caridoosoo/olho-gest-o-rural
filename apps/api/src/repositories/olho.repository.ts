import type {
  ArquivoLcdprResult,
  ExtractedFieldCardDraft,
  FiscalProviderName,
  NormalizedInboundEmail,
  PainelPosicaoBarterResult,
  ParsedNfeDocument,
} from '@olho/fiscal-engine';
import type {
  AmbienteSefaz,
  BancoRuralHomologado,
  CanalCapturaFiscal,
  CapturaMultimodalInput,
  CategoriaEraRebanho,
  ConciliarLoteInput,
  ConsumoEstoqueCampoInput,
  ContratoProducaoBarterCreateInput,
  EmitirNfpeRapidaInput,
  ExportarLcdprQueryInput,
  ImportarExtratoInput,
  LancamentoFinanceiroCreateInput,
  MatchConciliacaoSugestao,
  ModoInterfaceFazenda,
  MovimentacaoRebanhoCreateInput,
  NotaConfirmar1ToqueInput,
  OfflineMutationEnvelope,
  OnboardingCreateInput,
  ParcelaBaixarInput,
  PerfilProdutivoFazenda,
  PlanoAssinatura,
  PropriedadeUpdateConfigInput,
  SincronizarAdapecInput,
  SincronizarSefazDfeInput,
  StatusContratoBarter,
  StatusTriagemDocumento,
  SubscriptionStatus,
  TipoCentroOperacional,
  TipoContaCaixa,
  TipoContratoBarter,
  TipoEventoRebanho,
  UploadCertificadoA1Input,
  WhatsappWebhookPayloadInput,
} from '@olho/shared';
import type { AuthPrincipal, TenantMemberContext } from '../auth/auth-context.js';

export interface SubscriptionSummaryDto {
  id: string;
  tenantId: string;
  planName: PlanoAssinatura;
  status: SubscriptionStatus;
  trialEndsAt: string;
  currentPeriodEnd: string | null;
  mpPreapprovalId: string | null;
  mpPayerId: string | null;
  daysRemaining: number;
  isReadOnly: boolean;
}

export interface AdminAccountSummaryDto {
  tenantId: string;
  propriedadeId: string;
  nomeFazenda: string;
  municipio: string | null;
  uf: string;
  nomeProdutor: string;
  email: string;
  cpfCnpj: string | null;
  subscriptionStatus: SubscriptionStatus;
  planName: PlanoAssinatura;
  trialEndsAt: string;
  daysRemaining: number;
  allowSupportAccess: boolean;
  createdAt: string;
}

export interface AdminAuditLogDto {
  id: string;
  adminId: string;
  adminEmail?: string;
  targetUserId: string | null;
  targetTenantId: string | null;
  nomeFazenda?: string | null;
  action: string;
  reason: string;
  ipAddress: string | null;
  createdAt: string;
}

export interface AdminImpersonationSessionDto {
  auditLogId: string;
  targetTenantId: string;
  targetPropriedadeId: string;
  nomeFazenda: string;
  nomeProdutor: string;
  emailProdutor: string;
  allowSupportAccess: boolean;
  startedAt: string;
}

export interface PropriedadeSummaryDto {
  id: string;
  tenantId: string;
  nome: string;
  municipio: string | null;
  uf: string;
  areaTotalHa?: number | null;
  perfilProdutivo: PerfilProdutivoFazenda;
  modoInterface: ModoInterfaceFazenda;
  emailInboundSlug: string;
  emailInboundEndereco: string;
  modeloDemonstracao: boolean;
  estoqueAtivo: boolean;
  estoqueConferenciaInicialPendente: boolean;
  allowSupportAccess?: boolean;
}

export interface ContaCaixaDto {
  id: string;
  tenantId: string;
  propriedadeId: string | null;
  nome: string;
  tipo: TipoContaCaixa;
  saldoInicial: number;
  saldoAtualEstimado: number;
}

export interface CentroOperacionalDto {
  id: string;
  tenantId: string;
  propriedadeId: string;
  tipo: TipoCentroOperacional;
  nome: string;
  areaHa: number | null;
}

export interface NotaCard1ToqueDto {
  id: string;
  tenantId: string;
  propriedadeId: string;
  chaveAcesso: string | null;
  numeroNota: number | null;
  serie: number | null;
  dataEmissao: string | null;
  emitenteNome: string | null;
  emitenteDocumento: string | null;
  valorTotal: number;
  statusTriagem: StatusTriagemDocumento;
  canalCaptura: CanalCapturaFiscal;
  categoriaPrincipalSugeridaId: string;
  resumoAmigavel: {
    tituloCurto: string;
    textoExplicativo: string;
    categoriaPrincipalNome: string;
    quantidadeParcelas: number;
    primeiroVencimento: string;
  };
}

export interface OnboardingResultDto {
  tenantId: string;
  propriedade: PropriedadeSummaryDto;
  contasCaixa: ContaCaixaDto[];
  centrosOperacionaisCriados: CentroOperacionalDto[];
  notasDemonstracaoPendentes: NotaCard1ToqueDto[];
}

export interface LimparDemonstracaoResultDto {
  propriedadeId: string;
  modeloDemonstracaoAtivo: boolean;
  notasRemovidas: number;
  lancamentosRemovidos: number;
  insumosRemovidos: number;
  centrosRemovidos: number;
}

export interface IngerirNotaResultDto {
  deduplicada: boolean;
  nota: NotaCard1ToqueDto;
}

export interface InboundEmailProcessResultDto {
  messageId: string;
  statusProcessamento:
    | 'processado'
    | 'sem_anexo_fiscal'
    | 'destinatario_desconhecido'
    | 'duplicado_message_id';
  propriedadeId: string | null;
  notasIngeridas: number;
  notasDeduplicadas: number;
}

export interface ConfirmarNota1ToqueResultDto {
  jaProcessada: boolean;
  documentoFiscalId: string;
  lancamentoId: string;
  parcelasCriadas: number;
  itensEstoqueSombra: number;
}

export interface InsumoEstoqueDto {
  id: string;
  propriedadeId: string;
  categoriaId: string | null;
  nome: string;
  codigoNcmPadrao: string | null;
  unidadeControle: string;
  saldoAtual: number;
  estoqueMinimo?: number | null;
  custoMedioUnitario: number;
}

export interface ParcelaDto {
  id: string;
  lancamentoId: string;
  propriedadeId: string;
  numeroParcela: number;
  totalParcelas: number;
  dataVencimento: string;
  dataPagamento: string | null;
  valorParcela: number;
  jurosMulta: number;
  desconto: number;
  valorRetencaoImposto: number;
  valorPago: number | null;
  status: 'pendente' | 'pago' | 'cancelado';
  contaCaixaId: string | null;
  contaDestinoSuprimentoId: string | null;
}

export interface LancamentoCreatedDto {
  id: string;
  propriedadeId: string;
  natureza: 'despesa' | 'receita' | 'transferencia_interna';
  categoriaId: string;
  descricao: string;
  valorTotal: number;
  compoeLcdpr: boolean;
  deduplicadoPorClientMutationId: boolean;
  parcelas: ParcelaDto[];
}

export interface ResumoCaixaPropriedadeDto {
  propriedadeId: string;
  receitaBruta: number;
  impostosRetidosFonte: number;
  entradasLiquidasCaixa: number;
  saidasAtividadeRural: number;
  saidasNaoDedutiveisPessoais: number;
  resultadoLiquidoFazenda: number;
  contas: ContaCaixaDto[];
}

export interface SyncMutationItemResult {
  clientMutationId: string;
  status: 'applied' | 'duplicate_ignored' | 'error';
  entidadeId?: string;
  errorCode?: string;
  errorMessage?: string;
}

export type SemaforoDivergenciaRebanho = 'sincronizado' | 'atencao' | 'divergente';

export interface EspelhoRebanhoItemDto {
  categoriaEra: CategoriaEraRebanho;
  nomeExibicao: string;
  saldoPastoReal: number;
  saldoFichaAdapec: number;
  divergenciaCabecas: number;
  semaforo: SemaforoDivergenciaRebanho;
}

export interface MovimentacaoRebanhoDto {
  id: string;
  propriedadeId: string;
  tipoEvento: TipoEventoRebanho;
  categoriaEra: CategoriaEraRebanho;
  direcaoMovimento: 1 | -1;
  quantidadeCabecas: number;
  afetaSaldoFisico: boolean;
  afetaSaldoAdapec: boolean;
  dataEvento: string;
  observacoes: string | null;
}

export interface EspelhoRebanhoPropriedadeDto {
  propriedadeId: string;
  totalPastoReal: number;
  totalFichaAdapec: number;
  divergenciaTotal: number;
  semaforoGeral: SemaforoDivergenciaRebanho;
  categorias: EspelhoRebanhoItemDto[];
  ultimosEventos: MovimentacaoRebanhoDto[];
}

export interface EmitirNfpeRapidaResultDto {
  documentoFiscalId: string;
  numeroNota: number;
  serie: number;
  chaveAcesso: string;
  protocoloAutorizacao: string;
  statusSefaz: 'autorizada';
  naturezaOperacao: string;
  cfop: string;
  destinatarioNome: string;
  valorBruto: number;
  valorFunruralRetido: number;
  valorLiquido: number;
  lancamentoFinanceiroId: string | null;
  cabecasBaixadasRebanho: number;
}

export interface CapturaMultimodalResultDto {
  nota: NotaCard1ToqueDto;
  extracao: ExtractedFieldCardDraft;
}

export interface WhatsappWebhookProcessResultDto {
  messageId: string;
  statusProcessamento:
    | 'card_criado'
    | 'duplicado_message_id'
    | 'remetente_nao_vinculado';
  propriedadeId: string | null;
  nota: NotaCard1ToqueDto | null;
}

export interface RaioXMaquinaDto {
  centroId: string;
  nome: string;
  tipo: TipoCentroOperacional;
  gastoCombustivelLubrificante: number;
  gastoPecasOficina: number;
  gastoOutros: number;
  gastoTotal: number;
  percentualCombustivel: number;
}

export interface AlertaGalpaoItemDto {
  insumoId: string;
  nome: string;
  unidadeControle: string;
  saldoAtual: number;
  estoqueMinimo: number;
  custoMedioUnitario: number;
  valorImobilizado: number;
  abaixoDoMinimo: boolean;
  nivel: 'critico' | 'atencao' | 'ok';
}

export interface PainelCustosOperacionaisDto {
  propriedadeId: string;
  pecuaria: {
    cabecasAtivasPasto: number;
    custoTotalPecuaria: number;
    custoPorCabecaMes: number;
    ganhoArrobasMesReferencia: number;
    custoEstimadoPorArroba: number;
  };
  terra: {
    areaTotalHa: number;
    custoOperacionalTotal: number;
    custoPorHectare: number;
    centrosArea: Array<{
      centroId: string;
      nome: string;
      tipo: TipoCentroOperacional;
      areaHa: number | null;
      gastoTotal: number;
      custoPorHa: number;
    }>;
  };
  raioXMaquinas: RaioXMaquinaDto[];
  alertasGalpao: AlertaGalpaoItemDto[];
}

export interface ConsumoEstoqueResultDto {
  movimentacaoId: string;
  insumoId: string;
  nomeInsumo: string;
  unidadeControle: string;
  quantidadeConsumida: number;
  saldoAnterior: number;
  saldoAtual: number;
  estoqueMinimo: number;
  abaixoDoMinimo: boolean;
  deduplicadoPorClientMutationId: boolean;
}

export interface CertificadoFiscalPublicoDto {
  id: string;
  documentoTitular: string;
  inscricaoEstadual: string | null;
  nomeRazaoSocial: string;
  ambienteSefaz: AmbienteSefaz;
  emitidoParaCn: string;
  serialNumberHex: string;
  validoDe: string;
  validoAte: string;
  status: 'ativo' | 'expirado' | 'revogado' | 'erro_senha';
  criptografiaCofre: 'AES-256-GCM';
}

export interface StatusFiscalPropriedadeDto {
  propriedadeId: string;
  certificado: CertificadoFiscalPublicoDto | null;
  gatewayAtivo: FiscalProviderName;
  provedorPrimarioPreferido: FiscalProviderName;
  fallbackLocalAtivo: boolean;
  conectorSefazDfe: {
    status: 'ativo' | 'pausado' | 'aguardando_janela_sefaz' | 'erro_autenticacao';
    ultimoNsu: string;
    maxNsu: string | null;
    proximaConsultaPermitidaEm: string | null;
    ultimaExecucaoEm: string | null;
  };
}

export interface SincronizarSefazDfeResultDto {
  propriedadeId: string;
  gatewayUtilizado: FiscalProviderName;
  cStat: string;
  xMotivo: string;
  ultimoNsu: string;
  maxNsu: string;
  notasNovasIngeridas: number;
  notasDeduplicadas: number;
  aguardarMinutosJanelaSefaz: number;
  proximaConsultaPermitidaEm: string;
  statusConector: 'ativo' | 'aguardando_janela_sefaz';
}

export interface OlhoRepository {
  executarOnboarding(
    principal: AuthPrincipal,
    input: OnboardingCreateInput,
    inboundDomain: string,
  ): Promise<OnboardingResultDto>;

  listarPropriedades(
    member: TenantMemberContext,
    inboundDomain: string,
  ): Promise<PropriedadeSummaryDto[]>;

  atualizarConfiguracoesPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
    input: PropriedadeUpdateConfigInput,
    inboundDomain: string,
  ): Promise<PropriedadeSummaryDto>;

  listarCentrosOperacionais(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<CentroOperacionalDto[]>;

  listarLancamentosRecentes(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<LancamentoCreatedDto[]>;

  limparDadosDemonstracao(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<LimparDemonstracaoResultDto>;

  ingerirEmailInbound(
    email: NormalizedInboundEmail,
  ): Promise<InboundEmailProcessResultDto>;

  ingerirXmlManualAutenticado(
    member: TenantMemberContext,
    propriedadeId: string,
    parsed: ParsedNfeDocument,
    canalCaptura?: CanalCapturaFiscal,
  ): Promise<IngerirNotaResultDto>;

  listarNotasPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
    statusTriagem?: StatusTriagemDocumento,
  ): Promise<NotaCard1ToqueDto[]>;

  confirmarNota1Toque(
    member: TenantMemberContext,
    documentoFiscalId: string,
    input: NotaConfirmar1ToqueInput,
  ): Promise<ConfirmarNota1ToqueResultDto>;

  listarEstoquePropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<{
    propriedadeId: string;
    estoqueConferenciaInicialPendente: boolean;
    itens: InsumoEstoqueDto[];
  }>;

  criarLancamentoFinanceiro(
    member: TenantMemberContext,
    input: LancamentoFinanceiroCreateInput,
  ): Promise<LancamentoCreatedDto>;

  baixarParcelaFinanceira(
    member: TenantMemberContext,
    parcelaId: string,
    input: ParcelaBaixarInput,
  ): Promise<ParcelaDto>;

  obterResumoCaixaPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<ResumoCaixaPropriedadeDto>;

  processarBatchMutacoesOffline(
    member: TenantMemberContext,
    mutations: OfflineMutationEnvelope[],
  ): Promise<{ processedCount: number; results: SyncMutationItemResult[] }>;

  obterEspelhoRebanho(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<EspelhoRebanhoPropriedadeDto>;

  registrarMovimentacaoRebanho(
    member: TenantMemberContext,
    input: MovimentacaoRebanhoCreateInput,
  ): Promise<MovimentacaoRebanhoDto>;

  sincronizarFichaAdapec(
    member: TenantMemberContext,
    propriedadeId: string,
    input: SincronizarAdapecInput,
  ): Promise<EspelhoRebanhoPropriedadeDto>;

  emitirNfpeRapida(
    member: TenantMemberContext,
    propriedadeId: string,
    input: EmitirNfpeRapidaInput,
  ): Promise<EmitirNfpeRapidaResultDto>;

  exportarLcdprTxt(
    member: TenantMemberContext,
    propriedadeId: string,
    query: ExportarLcdprQueryInput,
  ): Promise<ArquivoLcdprResult>;

  vincularTelefoneWhatsapp(
    principal: AuthPrincipal,
    telefoneWhatsapp: string,
  ): Promise<{ usuarioId: string; telefoneWhatsapp: string }>;

  capturarCardMultimodal(
    member: TenantMemberContext,
    propriedadeId: string,
    input: CapturaMultimodalInput,
  ): Promise<CapturaMultimodalResultDto>;

  processarWebhookWhatsappBot(
    input: WhatsappWebhookPayloadInput,
  ): Promise<WhatsappWebhookProcessResultDto>;

  obterPainelCustosOperacionais(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<PainelCustosOperacionaisDto>;

  consumirInsumoEstoqueCampo(
    member: TenantMemberContext,
    propriedadeId: string,
    input: ConsumoEstoqueCampoInput,
  ): Promise<ConsumoEstoqueResultDto>;

  salvarCertificadoDigitalA1(
    member: TenantMemberContext,
    propriedadeId: string,
    input: UploadCertificadoA1Input,
    vaultMasterKeyHex: string,
  ): Promise<StatusFiscalPropriedadeDto>;

  obterStatusFiscalPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<StatusFiscalPropriedadeDto>;

  sincronizarSefazDfeAgora(
    member: TenantMemberContext,
    propriedadeId: string,
    input: SincronizarSefazDfeInput,
  ): Promise<SincronizarSefazDfeResultDto>;

  gerarExtratoOfxExemplo(
    member: TenantMemberContext,
    propriedadeId: string,
    contaCaixaId: string,
    banco: BancoRuralHomologado,
  ): Promise<{ banco: BancoRuralHomologado; conteudoOfx: string }>;

  importarExtratoBancario(
    member: TenantMemberContext,
    propriedadeId: string,
    contaCaixaId: string,
    input: ImportarExtratoInput,
  ): Promise<ImportarExtratoResultDto>;

  listarPendenciasConciliacao(
    member: TenantMemberContext,
    propriedadeId: string,
    contaCaixaId: string,
  ): Promise<{ contaCaixaId: string; itens: ItemExtratoPersistidoDto[] }>;

  confirmarConciliacaoLote(
    member: TenantMemberContext,
    propriedadeId: string,
    input: ConciliarLoteInput,
  ): Promise<ConfirmarConciliacaoLoteResultDto>;

  listarContratosBarter(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<PainelContratosBarterDto>;

  criarContratoBarter(
    member: TenantMemberContext,
    input: ContratoProducaoBarterCreateInput,
  ): Promise<ContratoBarterDto>;

  atualizarStatusContratoBarter(
    member: TenantMemberContext,
    propriedadeId: string,
    contratoId: string,
    status: StatusContratoBarter,
  ): Promise<ContratoBarterDto>;

  obterAssinaturaTenant(member: TenantMemberContext): Promise<SubscriptionSummaryDto>;

  registrarPreapprovalMercadoPago(
    member: TenantMemberContext,
    params: {
      planName: PlanoAssinatura;
      mpPreapprovalId: string;
      mpPayerId?: string | null;
      status?: SubscriptionStatus;
    },
  ): Promise<SubscriptionSummaryDto>;

  atualizarAssinaturaPorWebhookMercadoPago(params: {
    mpPreapprovalId?: string;
    tenantId?: string;
    mpPayerId?: string;
    status: SubscriptionStatus;
  }): Promise<SubscriptionSummaryDto | null>;

  atualizarPermissaoSuporteLgpd(
    member: TenantMemberContext,
    propriedadeId: string,
    allowSupportAccess: boolean,
  ): Promise<{ tenantId: string; propriedadeId: string; allowSupportAccess: boolean }>;

  listarContasSuperAdmin(principal: AuthPrincipal): Promise<AdminAccountSummaryDto[]>;

  listarAuditLogsSuperAdmin(principal: AuthPrincipal): Promise<AdminAuditLogDto[]>;

  registrarImpersonationSuperAdmin(
    principal: AuthPrincipal,
    input: {
      targetTenantId: string;
      targetUserId?: string | null;
      reason: string;
      ipAddress?: string | null;
    },
  ): Promise<AdminImpersonationSessionDto>;
}

export interface ItemExtratoPersistidoDto {
  id: string;
  contaCaixaId: string;
  bancoOrigem: BancoRuralHomologado;
  fitId: string;
  dataTransacao: string;
  tipoTransacao: 'credito' | 'debito';
  valor: number;
  memo: string;
  documentoReferencia: string | null;
  statusConciliacao: 'pendente' | 'conciliado' | 'ignorado';
  sugestaoMatch: MatchConciliacaoSugestao;
}

export interface ImportarExtratoResultDto {
  propriedadeId: string;
  contaCaixaId: string;
  banco: BancoRuralHomologado;
  itensNovosImportados: number;
  itensDuplicadosIgnorados: number;
  pendentesConciliacao: ItemExtratoPersistidoDto[];
}

export interface ConfirmarConciliacaoLoteResultDto {
  propriedadeId: string;
  contaCaixaId: string;
  processadosCount: number;
  parcelasBaixadasCount: number;
  lancamentosAvulsosCriadosCount: number;
}

export interface ContratoBarterDto {
  id: string;
  propriedadeId: string;
  tipo: TipoContratoBarter;
  numeroContrato: string;
  parceiroNome: string;
  produtoAgro: string;
  unidadeFisica: string;
  quantidadeComprometida: number;
  precoFixadoUnitario: number | null;
  valorTotalEstimado: number | null;
  dataVencimentoEntrega: string;
  status: StatusContratoBarter;
  observacoes: string | null;
}

export interface PainelContratosBarterDto {
  propriedadeId: string;
  contratos: ContratoBarterDto[];
  posicao: PainelPosicaoBarterResult;
}
