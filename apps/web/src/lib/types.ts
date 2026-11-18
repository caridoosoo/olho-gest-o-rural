import type {
  AmbienteSefaz,
  BancoRuralHomologado,
  CanalCapturaFiscal,
  CategoriaEraRebanho,
  MatchConciliacaoSugestao,
  ModoInterfaceFazenda,
  PerfilProdutivoFazenda,
  PlanoAssinatura,
  StatusContratoBarter,
  StatusTriagemDocumento,
  SubscriptionStatus,
  TipoCentroOperacional,
  TipoContaCaixa,
  TipoContratoBarter,
  TipoEventoRebanho,
  UserRole,
} from '@olho/shared';

export interface SubscriptionView {
  id: string;
  tenantId: string;
  planName: PlanoAssinatura;
  status: SubscriptionStatus;
  trialEndsAt: string;
  currentPeriodEnd: string | null;
  mpPreapprovalId: string | null;
  daysRemaining: number;
  isReadOnly: boolean;
}

export interface MfaFactorView {
  factorId: string;
  friendlyName: string;
  status: 'unverified' | 'verified';
  createdAt: string;
}

export interface MfaEnrollmentChallengeView {
  factorId: string;
  friendlyName: string;
  secret: string;
  otpauthUri: string;
  qrCodeSvgDataUrl: string;
  devCurrentCodePreview?: string;
}

export interface AdminAccountView {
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

export interface AdminAuditLogView {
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

export interface ImpersonationBannerStateView {
  auditLogId: string;
  targetTenantId: string;
  targetPropriedadeId: string;
  nomeFazenda: string;
  nomeProdutor: string;
  emailProdutor: string;
  adminAccessTokenBackup: string;
  impersonatedAccessToken: string;
  startedAt: string;
}

export interface PropriedadeView {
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
  userRole?: UserRole;
}

export interface ContaCaixaView {
  id: string;
  tenantId: string;
  propriedadeId: string | null;
  nome: string;
  tipo: TipoContaCaixa;
  saldoInicial: number;
  saldoAtualEstimado: number;
}

export interface CentroOperacionalView {
  id: string;
  tenantId: string;
  propriedadeId: string;
  tipo: TipoCentroOperacional;
  nome: string;
  areaHa: number | null;
}

export interface NotaCard1ToqueView {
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

export interface ParcelaView {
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

export interface LancamentoView {
  id: string;
  propriedadeId: string;
  natureza: 'despesa' | 'receita' | 'transferencia_interna';
  categoriaId: string;
  descricao: string;
  valorTotal: number;
  compoeLcdpr: boolean;
  parcelas: ParcelaView[];
}

export interface ResumoCaixaView {
  propriedadeId: string;
  receitaBruta: number;
  impostosRetidosFonte: number;
  entradasLiquidasCaixa: number;
  saidasAtividadeRural: number;
  saidasNaoDedutiveisPessoais: number;
  resultadoLiquidoFazenda: number;
  contas: ContaCaixaView[];
}

export interface InsumoEstoqueView {
  id: string;
  propriedadeId: string;
  categoriaId: string | null;
  nome: string;
  codigoNcmPadrao: string | null;
  unidadeControle: string;
  saldoAtual: number;
  custoMedioUnitario: number;
}

export type SemaforoDivergenciaView = 'sincronizado' | 'atencao' | 'divergente';

export interface EspelhoRebanhoItemView {
  categoriaEra: CategoriaEraRebanho;
  nomeExibicao: string;
  saldoPastoReal: number;
  saldoFichaAdapec: number;
  divergenciaCabecas: number;
  semaforo: SemaforoDivergenciaView;
}

export interface MovimentacaoRebanhoView {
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

export interface EspelhoRebanhoView {
  propriedadeId: string;
  totalPastoReal: number;
  totalFichaAdapec: number;
  divergenciaTotal: number;
  semaforoGeral: SemaforoDivergenciaView;
  categorias: EspelhoRebanhoItemView[];
  ultimosEventos: MovimentacaoRebanhoView[];
}

export interface EmitirNfpeResultView {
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

export interface ResumoMesQ200View {
  mesAno: string;
  entradaCentavos: number;
  saidaCentavos: number;
  saldoFinalCentavos: number;
  naturezaSaldo: 'P' | 'N';
}

export interface ArquivoLcdprView {
  nomeArquivo: string;
  conteudoTxt: string;
  totalLinhas: number;
  resumo: {
    anoBase: number;
    quantidadeQ100: number;
    totalEntradasCentavos: number;
    totalSaidasCentavos: number;
    saldoAcumuladoCentavos: number;
    mesesQ200: ResumoMesQ200View[];
  };
}

export interface SessaoContadorDemoView {
  accessToken: string;
  usuarioId: string;
  papel: 'contador';
  propriedadeId: string;
  nomeContador: string;
  emailContador: string;
}

export interface RaioXMaquinaView {
  centroId: string;
  nome: string;
  tipo: TipoCentroOperacional;
  gastoCombustivelLubrificante: number;
  gastoPecasOficina: number;
  gastoOutros: number;
  gastoTotal: number;
  percentualCombustivel: number;
}

export interface AlertaGalpaoItemView {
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

export interface PainelCustosOperacionaisView {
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
  raioXMaquinas: RaioXMaquinaView[];
  alertasGalpao: AlertaGalpaoItemView[];
}

export interface CertificadoFiscalPublicoView {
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

export interface StatusFiscalPropriedadeView {
  propriedadeId: string;
  certificado: CertificadoFiscalPublicoView | null;
  gatewayAtivo: 'mock' | 'nuvem_fiscal' | 'focus_nfe';
  provedorPrimarioPreferido: 'mock' | 'nuvem_fiscal' | 'focus_nfe';
  fallbackLocalAtivo: boolean;
  conectorSefazDfe: {
    status: 'ativo' | 'pausado' | 'aguardando_janela_sefaz' | 'erro_autenticacao';
    ultimoNsu: string;
    maxNsu: string | null;
    proximaConsultaPermitidaEm: string | null;
    ultimaExecucaoEm: string | null;
  };
}

export interface SincronizarSefazDfeResultView {
  propriedadeId: string;
  gatewayUtilizado: 'mock' | 'nuvem_fiscal' | 'focus_nfe';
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

export interface CapturaMultimodalResultView {
  nota: NotaCard1ToqueView;
  extracao: {
    natureza: 'despesa' | 'receita' | 'transferencia_interna';
    descricao: string;
    itemNomeEstoque: string;
    fornecedorOuParceiro: string;
    quantidade: number;
    unidade: string;
    valorUnitario: number;
    valorTotal: number;
    categoriaId: string;
    categoriaNome: string;
    centroOperacionalSugeridoId: string | null;
    motorExtracao: 'gemini_flash' | 'deterministico_local';
    tituloCurto: string;
    textoExplicativo: string;
  };
}

export interface ItemExtratoPersistidoView {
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

export interface ImportarExtratoResultView {
  propriedadeId: string;
  contaCaixaId: string;
  banco: BancoRuralHomologado;
  itensNovosImportados: number;
  itensDuplicadosIgnorados: number;
  pendentesConciliacao: ItemExtratoPersistidoView[];
}

export interface ConfirmarConciliacaoLoteResultView {
  propriedadeId: string;
  contaCaixaId: string;
  processadosCount: number;
  parcelasBaixadasCount: number;
  lancamentosAvulsosCriadosCount: number;
}

export interface ContratoBarterView {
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

export interface PosicaoProdutoBarterView {
  produtoAgro: string;
  unidadeFisica: string;
  quantidadeTotalComprometida: number;
  valorTotalFixadoEstimado: number;
  quantidadePrevisaoSafraOuRebanho?: number;
  saldoLivreDisponivel?: number;
  percentualComprometido?: number;
}

export interface PainelContratosBarterView {
  propriedadeId: string;
  contratos: ContratoBarterView[];
  posicao: {
    contratosAtivosCount: number;
    valorTotalComprometidoGeral: number;
    posicaoPorProduto: PosicaoProdutoBarterView[];
  };
}
