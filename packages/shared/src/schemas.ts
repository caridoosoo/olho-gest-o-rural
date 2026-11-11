import { z } from 'zod';
import {
  CategoriaEraRebanhoEnum,
  FormaPagamentoEnum,
  ModoInterfaceFazendaEnum,
  NaturezaFinanceiraEnum,
  OrigemLancamentoEnum,
  PerfilProdutivoFazendaEnum,
  RegimeFunruralEnum,
  StatusParcelaFinanceiraEnum,
  TipoCentroOperacionalEnum,
  TipoContaCaixaEnum,
  TipoDocumentoIdentificacaoEnum,
  TipoEventoRebanhoEnum,
  TipoExploracaoImovelEnum,
  TipoVinculoParticipanteLcdprEnum,
} from './enums.js';

export const CpfCnpjDigitosSchema = z
  .string()
  .transform((val) => val.replace(/\D/g, ''))
  .refine((val) => val.length === 11 || val.length === 14, {
    message: 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.',
  });

export const ChaveAcessoNfeSchema = z
  .string()
  .transform((val) => val.replace(/\D/g, ''))
  .refine((val) => val.length === 44, {
    message: 'A chave de acesso da NF-e/NFP-e deve conter exatamente 44 dígitos.',
  });

// 1. Bloco 0045 LCDPR: Participantes de Condomínio / Parceria / Arrendamento
export const ParticipanteExploracaoSchema = z.object({
  cpfCnpj: CpfCnpjDigitosSchema,
  nomeRazaoSocial: z.string().min(2).max(160),
  tipoVinculo: TipoVinculoParticipanteLcdprEnum,
  percentual: z.number().gt(0).lte(100),
});
export type ParticipanteExploracaoInput = z.infer<typeof ParticipanteExploracaoSchema>;

export const PropriedadeCreateSchema = z
  .object({
    nome: z.string().min(2).max(140),
    municipio: z.string().max(100).optional(),
    uf: z.string().length(2).toUpperCase(),
    areaTotalHa: z.number().nonnegative().optional(),
    perfilProdutivo: PerfilProdutivoFazendaEnum.default('pecuaria'),
    modoInterface: ModoInterfaceFazendaEnum.default('essencial'),
    emailInboundSlug: z
      .string()
      .min(3)
      .max(80)
      .regex(/^[a-z0-9-]+$/, 'Use apenas letras minúsculas, números e hífens.'),
    cibNirf: z.string().max(20).optional(),
    tipoExploracao: TipoExploracaoImovelEnum.default('individual'),
    participacaoTitularPct: z.number().gt(0).lte(100).default(100),
    participantesExploracao: z.array(ParticipanteExploracaoSchema).default([]),
  })
  .superRefine((data, ctx) => {
    if (data.tipoExploracao !== 'individual' && data.participacaoTitularPct < 100) {
      const somaOutros = data.participantesExploracao.reduce((acc, p) => acc + p.percentual, 0);
      const total = Math.round((data.participacaoTitularPct + somaOutros) * 100) / 100;
      if (data.participantesExploracao.length > 0 && Math.abs(total - 100) > 0.05) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['participantesExploracao'],
          message: `A soma da participação do titular (${data.participacaoTitularPct}%) com os demais participantes (${somaOutros}%) deve fechar 100% para o LCDPR.`,
        });
      }
    }
  });
export type PropriedadeCreateInput = z.infer<typeof PropriedadeCreateSchema>;

// 2. Inscrição Fiscal (Produtor PF CPF + IE ou PJ)
export const InscricaoFiscalCreateSchema = z.object({
  propriedadeId: z.string().uuid(),
  tipoDocumento: z.enum(['CPF', 'CNPJ']),
  documento: CpfCnpjDigitosSchema,
  inscricaoEstadual: z.string().max(20).optional(),
  nomeRazaoSocial: z.string().min(2).max(160),
  uf: z.string().length(2).toUpperCase(),
  regimeFunrural: RegimeFunruralEnum.default('comercializacao'),
  serieNfpePadrao: z.number().int().positive().default(1),
});

// 3. Centros Operacionais Híbridos (Pasto, Lote, Talhão, Safra/ILP, Máquina)
export const CentroOperacionalCreateSchema = z.object({
  propriedadeId: z.string().uuid(),
  parentId: z.string().uuid().nullable().optional(),
  tipo: TipoCentroOperacionalEnum,
  nome: z.string().min(1).max(120),
  codigo: z.string().max(30).optional(),
  areaHa: z.number().nonnegative().optional(),
  metadados: z.record(z.unknown()).default({}),
});

// 4. Contas Caixa & Suprimento do Gerente
export const ContaCaixaCreateSchema = z.object({
  propriedadeId: z.string().uuid().nullable().optional(),
  nome: z.string().min(2).max(120),
  tipo: TipoContaCaixaEnum.default('banco'),
  responsavelUsuarioId: z.string().uuid().nullable().optional(),
  codigoBancoFebraban: z.string().max(5).optional(),
  agencia: z.string().max(10).optional(),
  contaNumero: z.string().max(20).optional(),
  saldoInicial: z.number().default(0),
});

// 5. Parcela Financeira com Retenção FUNRURAL/SENAR na Fonte separada de Desconto
export const ParcelaFinanceiraInputSchema = z.object({
  numeroParcela: z.number().int().positive().default(1),
  totalParcelas: z.number().int().positive().default(1),
  dataVencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dataPagamento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  valorParcela: z.number().nonnegative(),
  jurosMulta: z.number().nonnegative().default(0),
  desconto: z.number().nonnegative().default(0),
  valorRetencaoImposto: z.number().nonnegative().default(0),
  detalheRetencaoImposto: z
    .object({
      funrural: z.number().nonnegative().optional(),
      senar: z.number().nonnegative().optional(),
      fundoEstadual: z.number().nonnegative().optional(),
      irrf: z.number().nonnegative().optional(),
    })
    .default({}),
  valorPago: z.number().nonnegative().nullable().optional(),
  status: StatusParcelaFinanceiraEnum.default('pendente'),
  formaPagamento: FormaPagamentoEnum.optional(),
  contaCaixaId: z.string().uuid().nullable().optional(),
  contaDestinoSuprimentoId: z.string().uuid().nullable().optional(),
});
export type ParcelaFinanceiraInput = z.infer<typeof ParcelaFinanceiraInputSchema>;

export function calcularLiquidoParcela(p: {
  valorParcela: number;
  jurosMulta?: number;
  desconto?: number;
  valorRetencaoImposto?: number;
}): number {
  const liquido =
    p.valorParcela +
    (p.jurosMulta ?? 0) -
    (p.desconto ?? 0) -
    (p.valorRetencaoImposto ?? 0);
  return Math.max(0, Math.round(liquido * 100) / 100);
}

// 6. Lançamento Financeiro "Pé no Barro" (Quant x Unit = Total)
export const LancamentoFinanceiroCreateSchema = z.object({
  propriedadeId: z.string().uuid(),
  natureza: NaturezaFinanceiraEnum,
  origem: OrigemLancamentoEnum.default('manual'),
  categoriaId: z.string().uuid(),
  parceiroId: z.string().uuid().nullable().optional(),
  centroOperacionalId: z.string().uuid().nullable().optional(),
  documentoFiscalId: z.string().uuid().nullable().optional(),
  descricao: z.string().min(2).max(240),
  dataCompetencia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantidade: z.number().positive().default(1),
  unidade: z.string().max(20).optional(),
  valorUnitario: z.number().nonnegative().optional(),
  valorTotal: z.number().nonnegative(),
  compoeLcdpr: z.boolean().optional(),
  observacoes: z.string().max(1000).optional(),
  clientMutationId: z.string().uuid().optional(),
  parcelas: z.array(ParcelaFinanceiraInputSchema).min(1),
});
export type LancamentoFinanceiroCreateInput = z.infer<typeof LancamentoFinanceiroCreateSchema>;

// 7. Movimentação de Rebanho: Físico vs. ADAPEC/SEFAZ
export const MovimentacaoRebanhoCreateSchema = z.object({
  propriedadeId: z.string().uuid(),
  centroOperacionalId: z.string().uuid().nullable().optional(),
  tipoEvento: TipoEventoRebanhoEnum,
  categoriaEra: CategoriaEraRebanhoEnum,
  direcaoMovimento: z.union([z.literal(1), z.literal(-1)]),
  quantidadeCabecas: z.number().int().positive(),
  pesoMedioKg: z.number().positive().optional(),
  afetaSaldoFisico: z.boolean().default(true),
  afetaSaldoAdapec: z.boolean().default(false),
  numeroGta: z.string().max(40).optional(),
  documentoFiscalId: z.string().uuid().nullable().optional(),
  dataEvento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  observacoes: z.string().max(500).optional(),
  clientMutationId: z.string().uuid().optional(),
});
export type MovimentacaoRebanhoCreateInput = z.infer<typeof MovimentacaoRebanhoCreateSchema>;

// 8. Envelope Universal de Sincronização Offline-First (PWA Dexie & Futuro Mobile Expo)
export const OfflineMutationEnvelopeSchema = z.object({
  clientMutationId: z.string().uuid(),
  propriedadeId: z.string().uuid(),
  operacao: z.enum([
    'lancamento.criar',
    'parcela.baixar',
    'nota.confirmar_1_toque',
    'estoque.consumir_campo',
    'rebanho.movimentar',
    'captura.multimodal',
  ]),
  criadoEmDispositivo: z.string().datetime(),
  payload: z.record(z.unknown()),
});
export type OfflineMutationEnvelope = z.infer<typeof OfflineMutationEnvelopeSchema>;

export const PartnerSummarySchema = z.object({
  nomeFantasia: z.string().min(1),
  tipoDocumento: TipoDocumentoIdentificacaoEnum.default('SEM_DOC'),
  documento: z.string().optional(),
});

export function slugifyEmailInboundFazenda(nome: string): string {
  const base = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base.length >= 3 ? base : `fazenda-${base || 'olho'}`;
}

// 9. Onboarding Inicial Multi-Fazenda + Flag "Fazenda Modelo" (Sandbox Instantâneo)
export const OnboardingCreateSchema = z
  .object({
    nomeTenant: z.string().min(2).max(140),
    nomePropriedade: z.string().min(2).max(140),
    municipio: z.string().max(100).optional(),
    uf: z.string().length(2).toUpperCase(),
    areaTotalHa: z.number().nonnegative().optional(),
    perfilProdutivo: PerfilProdutivoFazendaEnum.default('pecuaria'),
    modoInterface: ModoInterfaceFazendaEnum.default('essencial'),
    emailInboundSlug: z
      .string()
      .min(3)
      .max(80)
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    criarFazendaModelo: z.boolean().default(true),
    tipoExploracao: TipoExploracaoImovelEnum.default('individual'),
    participacaoTitularPct: z.number().gt(0).lte(100).default(100),
    participantesExploracao: z.array(ParticipanteExploracaoSchema).default([]),
  })
  .superRefine((data, ctx) => {
    if (data.tipoExploracao !== 'individual' && data.participacaoTitularPct < 100) {
      const somaOutros = data.participantesExploracao.reduce((acc, p) => acc + p.percentual, 0);
      const total = Math.round((data.participacaoTitularPct + somaOutros) * 100) / 100;
      if (data.participantesExploracao.length > 0 && Math.abs(total - 100) > 0.05) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['participantesExploracao'],
          message: `A soma da participação do titular (${data.participacaoTitularPct}%) com os demais participantes (${somaOutros}%) deve fechar 100% para o LCDPR.`,
        });
      }
    }
  });
export type OnboardingCreateInput = z.infer<typeof OnboardingCreateSchema>;

// 10. Confirmação de Nota Fiscal em 1 Toque (Financeiro + Estoque Sombra)
export const NotaConfirmar1ToqueSchema = z.object({
  categoriaId: z.string().uuid().optional(),
  centroOperacionalId: z.string().uuid().nullable().optional(),
  contaCaixaId: z.string().uuid().nullable().optional(),
  marcarPrimeiraParcelaPaga: z.boolean().default(false),
  dataPagamentoPrimeiraParcela: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  formaPagamento: FormaPagamentoEnum.optional(),
  clientMutationId: z.string().uuid().optional(),
});
export type NotaConfirmar1ToqueInput = z.infer<typeof NotaConfirmar1ToqueSchema>;

// 11. Baixa de Parcela (Regime de Caixa LCDPR + Retenção FUNRURAL/SENAR na Fonte)
export const ParcelaBaixarSchema = z.object({
  dataPagamento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  contaCaixaId: z.string().uuid(),
  formaPagamento: FormaPagamentoEnum.default('pix'),
  jurosMulta: z.number().nonnegative().default(0),
  desconto: z.number().nonnegative().default(0),
  valorRetencaoImposto: z.number().nonnegative().default(0),
  detalheRetencaoImposto: z
    .object({
      funrural: z.number().nonnegative().optional(),
      senar: z.number().nonnegative().optional(),
      fundoEstadual: z.number().nonnegative().optional(),
      irrf: z.number().nonnegative().optional(),
    })
    .default({}),
  clientMutationId: z.string().uuid().optional(),
});
export type ParcelaBaixarInput = z.infer<typeof ParcelaBaixarSchema>;

// 12. Upload Manual de XML Fiscal & Batch Sync Offline
export const UploadXmlManualSchema = z.object({
  xmlConteudo: z.string().min(20).max(2_100_000),
});

export const SyncOfflineBatchRequestSchema = z.object({
  mutations: z.array(OfflineMutationEnvelopeSchema).min(1).max(100),
});
export type SyncOfflineBatchRequest = z.infer<typeof SyncOfflineBatchRequestSchema>;

// 13. Atualização de Perfil Produtivo & Ativação do Galpão / Estoque Sombra
export const PropriedadeUpdateConfigSchema = z.object({
  perfilProdutivo: PerfilProdutivoFazendaEnum.optional(),
  modoInterface: ModoInterfaceFazendaEnum.optional(),
  estoqueAtivo: z.boolean().optional(),
  concluirConferenciaInicialEstoque: z.boolean().optional(),
});
export type PropriedadeUpdateConfigInput = z.infer<typeof PropriedadeUpdateConfigSchema>;

// 14. Etapa 6 — Emissor de NFP-e em < 1 Minuto ("Receitas Prontas" em 3 Toques)
export const TipoReceitaProntaNfpeEnum = z.enum([
  'venda_gado',
  'venda_graos',
  'remessa_conserto',
]);
export type TipoReceitaProntaNfpe = z.infer<typeof TipoReceitaProntaNfpeEnum>;

export const EmitirNfpeRapidaSchema = z.object({
  tipoOperacao: TipoReceitaProntaNfpeEnum,
  destinatarioNome: z.string().min(2).max(160),
  destinatarioDocumento: CpfCnpjDigitosSchema,
  destinatarioUf: z.string().length(2).toUpperCase().default('TO'),
  descricaoItemCustom: z.string().max(160).optional(),
  quantidade: z.number().positive(),
  valorUnitario: z.number().positive(),
  aliquotaFunruralPct: z.number().min(0).max(10).default(1.5),
  descontarFunruralNaNota: z.boolean().default(true),
  categoriaEraRebanho: CategoriaEraRebanhoEnum.default('boi_gordo'),
  numeroGta: z.string().max(40).optional(),
  centroOperacionalId: z.string().uuid().nullable().optional(),
  contaCaixaId: z.string().uuid().nullable().optional(),
  jaRecebidoNoBanco: z.boolean().default(true),
  dataEmissao: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  clientMutationId: z.string().uuid().optional(),
});
export type EmitirNfpeRapidaInput = z.infer<typeof EmitirNfpeRapidaSchema>;

// 15. Etapa 6 — Reconciliação Ficha Fiscal ADAPEC / SEFAZ
export const SincronizarAdapecSchema = z.object({
  categoriaEra: CategoriaEraRebanhoEnum.optional(),
  numeroProtocoloAdapec: z.string().max(50).optional(),
  dataDeclaracao: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});
export type SincronizarAdapecInput = z.infer<typeof SincronizarAdapecSchema>;

// 16. Etapa 6 — Exportação Oficial do LCDPR (.txt Receita Federal)
export const ExportarLcdprQuerySchema = z.object({
  ano: z.coerce.number().int().min(2020).max(2100).default(2026),
  cpfCnpjTitular: z.string().optional(),
  nomeTitular: z.string().min(2).max(160).optional(),
});
export type ExportarLcdprQueryInput = z.infer<typeof ExportarLcdprQuerySchema>;

// 17. Etapa 6 — Login Sem Atrito no Campo (OTP 6 dígitos + Senha)
export const AuthSolicitarOtpSchema = z.object({
  identificador: z.string().min(5).max(160), // E-mail ou celular/WhatsApp
});
export type AuthSolicitarOtpInput = z.infer<typeof AuthSolicitarOtpSchema>;

export const AuthVerificarOtpSchema = z.object({
  identificador: z.string().min(5).max(160),
  codigoOtp: z.string().regex(/^\d{6}$/, 'Digite os 6 números do código.'),
});
export type AuthVerificarOtpInput = z.infer<typeof AuthVerificarOtpSchema>;

export const AuthLoginSenhaSchema = z.object({
  email: z.string().email(),
  senha: z.string().min(6).max(128),
  nomeProdutor: z.string().min(2).max(120).optional(),
});
export type AuthLoginSenhaInput = z.infer<typeof AuthLoginSenhaSchema>;

export const CriarSessaoContadorDemoSchema = z.object({
  nomeContador: z.string().min(2).max(120).default('Contabilidade Agro Audit'),
  emailContador: z.string().email().default('contador@escritoriorural.com.br'),
});
export type CriarSessaoContadorDemoInput = z.infer<typeof CriarSessaoContadorDemoSchema>;

// 18. Etapa 7 — Copiloto Multimodal (Áudio, Foto de Cupom & WhatsApp), Galpão e Cofre SEFAZ A1
export const ModalidadeCapturaCampoEnum = z.enum([
  'audio_transcricao',
  'foto_recibo',
  'whatsapp_texto',
]);
export type ModalidadeCapturaCampo = z.infer<typeof ModalidadeCapturaCampoEnum>;

export const CapturaMultimodalSchema = z.object({
  modalidade: ModalidadeCapturaCampoEnum.default('audio_transcricao'),
  textoTranscritoOuOcr: z.string().trim().min(3).max(4000),
  imagemBase64: z.string().max(5_000_000).optional(),
  mimeType: z
    .enum(['image/jpeg', 'image/png', 'image/webp', 'audio/webm', 'audio/ogg'])
    .optional(),
  dataReferencia: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  clientMutationId: z.string().uuid().optional(),
});
export type CapturaMultimodalInput = z.infer<typeof CapturaMultimodalSchema>;

export const WhatsappWebhookPayloadSchema = z.object({
  messageId: z.string().trim().min(3).max(160),
  telefoneRemetente: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => v.length >= 10 && v.length <= 15, {
      message: 'Telefone WhatsApp inválido (informe DDI/DDD + número).',
    }),
  tipoMidia: z.enum(['texto', 'audio_transcrito', 'foto_recibo']).default('texto'),
  conteudoTexto: z.string().trim().min(3).max(4000),
  propriedadeIdOpcional: z.string().uuid().optional(),
});
export type WhatsappWebhookPayloadInput = z.infer<typeof WhatsappWebhookPayloadSchema>;

export const VincularTelefoneWhatsappSchema = z.object({
  telefoneWhatsapp: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => v.length >= 10 && v.length <= 15, {
      message: 'Informe um número de WhatsApp válido com DDD.',
    }),
});
export type VincularTelefoneWhatsappInput = z.infer<typeof VincularTelefoneWhatsappSchema>;

export const ConsumoEstoqueCampoSchema = z.object({
  insumoId: z.string().uuid(),
  quantidade: z.number().positive(),
  centroOperacionalId: z.string().uuid().nullable().optional(),
  dataMovimentacao: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  observacoes: z.string().max(400).optional(),
  clientMutationId: z.string().uuid().optional(),
});
export type ConsumoEstoqueCampoInput = z.infer<typeof ConsumoEstoqueCampoSchema>;

export const UploadCertificadoA1Schema = z.object({
  documentoTitular: CpfCnpjDigitosSchema,
  inscricaoEstadual: z.string().max(20).optional(),
  nomeRazaoSocial: z.string().min(2).max(160).optional(),
  certificadoPfxBase64: z.string().trim().min(16).max(2_500_000),
  senhaCertificado: z.string().min(4).max(128),
  ambienteSefaz: z.enum(['homologacao', 'producao']).default('homologacao'),
});
export type UploadCertificadoA1Input = z.infer<typeof UploadCertificadoA1Schema>;

export const SincronizarSefazDfeSchema = z.object({
  simularCstat656: z.boolean().default(false).optional(),
});
export type SincronizarSefazDfeInput = z.infer<typeof SincronizarSefazDfeSchema>;

// =============================================================================
// Etapa 8: Conciliação Bancária Rural (BB, Sicredi, Sicoob) & Contratos / Barter
// =============================================================================
export const ItemExtratoBancarioSchema = z.object({
  fitId: z.string().min(1).max(120),
  dataTransacao: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tipoTransacao: z.enum(['credito', 'debito']),
  valor: z.number().positive(),
  memo: z.string().min(1).max(255),
  documentoReferencia: z.string().max(80).optional(),
});
export type ItemExtratoBancario = z.infer<typeof ItemExtratoBancarioSchema>;

export const ImportarExtratoInputSchema = z.object({
  banco: z.enum(['banco_do_brasil', 'sicredi', 'sicoob', 'outro']).default('sicredi'),
  tipoArquivo: z.enum(['ofx', 'csv']),
  conteudoArquivo: z.string().min(10).max(5_000_000),
});
export type ImportarExtratoInput = z.infer<typeof ImportarExtratoInputSchema>;

export const MatchConciliacaoSugestaoSchema = z.object({
  fitId: z.string(),
  dataTransacao: z.string(),
  tipoTransacao: z.enum(['credito', 'debito']),
  valor: z.number(),
  memo: z.string(),
  parcelaCorrespondenteId: z.string().uuid().nullable(),
  descricaoParcela: z.string().nullable(),
  confianca: z.enum(['exata', 'alta', 'sugestao_avulsa', 'sem_correspondencia']),
  motivoMatch: z.string(),
  categoriaSugeridaId: z.string().nullable(),
});
export type MatchConciliacaoSugestao = z.infer<typeof MatchConciliacaoSugestaoSchema>;

export const ConciliarItemLoteSchema = z.object({
  fitId: z.string(),
  parcelaId: z.string().uuid().optional(),
  criarLancamentoAvulso: z.boolean().default(false).optional(),
  categoriaId: z.string().optional(),
  descricao: z.string().optional(),
  centroOperacionalId: z.string().uuid().nullable().optional(),
});
export type ConciliarItemLote = z.infer<typeof ConciliarItemLoteSchema>;

export const ConciliarLoteInputSchema = z.object({
  itens: z.array(ConciliarItemLoteSchema).min(1).max(500),
  contaCaixaId: z.string().uuid(),
});
export type ConciliarLoteInput = z.infer<typeof ConciliarLoteInputSchema>;

export const ContratoProducaoBarterCreateSchema = z.object({
  propriedadeId: z.string().uuid(),
  tipo: z.enum([
    'venda_futura_graos',
    'trava_arroba_boi',
    'barter_insumo_soja',
    'barter_insumo_milho',
    'outro',
  ]),
  numeroContrato: z.string().min(1).max(60),
  parceiroNome: z.string().min(2).max(140),
  produtoAgro: z.string().min(2).max(80),
  unidadeFisica: z.string().min(1).max(20),
  quantidadeComprometida: z.number().positive(),
  precoFixadoUnitario: z.number().positive().optional(),
  valorTotalEstimado: z.number().positive().optional(),
  dataVencimentoEntrega: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  observacoes: z.string().max(500).optional(),
});
export type ContratoProducaoBarterCreateInput = z.infer<
  typeof ContratoProducaoBarterCreateSchema
>;



