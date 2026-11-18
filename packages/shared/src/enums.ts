import { z } from 'zod';

export const PapelMembroTenantEnum = z.enum([
  'proprietario',
  'gerente',
  'operador_campo',
  'financeiro',
  'contador',
]);
export type PapelMembroTenant = z.infer<typeof PapelMembroTenantEnum>;

export const PerfilProdutivoFazendaEnum = z.enum(['pecuaria', 'lavoura', 'misto']);
export type PerfilProdutivoFazenda = z.infer<typeof PerfilProdutivoFazendaEnum>;

export const ModoInterfaceFazendaEnum = z.enum(['essencial', 'completo']);
export type ModoInterfaceFazenda = z.infer<typeof ModoInterfaceFazendaEnum>;

export const TipoExploracaoImovelEnum = z.enum([
  'individual',
  'condominio',
  'arrendamento',
  'parceria',
  'comodato',
]);
export type TipoExploracaoImovel = z.infer<typeof TipoExploracaoImovelEnum>;

export const TipoVinculoParticipanteLcdprEnum = z.enum([
  'condomino',
  'arrendador',
  'parceiro_outorgante',
  'parceiro_outorgado',
  'comodante',
]);
export type TipoVinculoParticipanteLcdpr = z.infer<typeof TipoVinculoParticipanteLcdprEnum>;

export const TipoDocumentoIdentificacaoEnum = z.enum([
  'CPF',
  'CNPJ',
  'ESTRANGEIRO',
  'SEM_DOC',
]);
export type TipoDocumentoIdentificacao = z.infer<typeof TipoDocumentoIdentificacaoEnum>;

export const RegimeFunruralEnum = z.enum(['comercializacao', 'folha_pagamento']);
export type RegimeFunrural = z.infer<typeof RegimeFunruralEnum>;

export const AmbienteSefazEnum = z.enum(['homologacao', 'producao']);
export type AmbienteSefaz = z.infer<typeof AmbienteSefazEnum>;

export const TipoCentroOperacionalEnum = z.enum([
  'pasto',
  'lote_rebanho',
  'talhao_lavoura',
  'safra_cultura',
  'maquina_implemento',
  'veiculo',
  'benfeitoria',
  'administrativo',
]);
export type TipoCentroOperacional = z.infer<typeof TipoCentroOperacionalEnum>;

export const NaturezaFinanceiraEnum = z.enum([
  'despesa',
  'receita',
  'transferencia_interna',
]);
export type NaturezaFinanceira = z.infer<typeof NaturezaFinanceiraEnum>;

export const EscopoProdutivoCategoriaEnum = z.enum(['todos', 'pecuaria', 'lavoura']);
export type EscopoProdutivoCategoria = z.infer<typeof EscopoProdutivoCategoriaEnum>;

export const TipoContaCaixaEnum = z.enum(['banco', 'suprimento_caixa', 'dinheiro_especie']);
export type TipoContaCaixa = z.infer<typeof TipoContaCaixaEnum>;

export const OrigemLancamentoEnum = z.enum([
  'manual',
  'nfe_automatica',
  'email_ia',
  'whatsapp_bot',
  'nfpe_emitida',
]);
export type OrigemLancamento = z.infer<typeof OrigemLancamentoEnum>;

export const StatusAprovacaoLancamentoEnum = z.enum([
  'aguardando_confirmacao',
  'confirmado',
  'ignorado',
]);
export type StatusAprovacaoLancamento = z.infer<typeof StatusAprovacaoLancamentoEnum>;

export const StatusParcelaFinanceiraEnum = z.enum(['pendente', 'pago', 'cancelado']);
export type StatusParcelaFinanceira = z.infer<typeof StatusParcelaFinanceiraEnum>;

export const FormaPagamentoEnum = z.enum([
  'pix',
  'boleto',
  'dinheiro',
  'transferencia',
  'cartao',
  'cheque',
  'barter',
]);
export type FormaPagamento = z.infer<typeof FormaPagamentoEnum>;

export const DirecaoDocumentoFiscalEnum = z.enum(['entrada', 'saida']);
export type DirecaoDocumentoFiscal = z.infer<typeof DirecaoDocumentoFiscalEnum>;

export const CanalCapturaFiscalEnum = z.enum([
  'inbound_email',
  'sefaz_dfe',
  'oauth_imap',
  'upload_manual',
  'whatsapp',
  'emissao_olho',
]);
export type CanalCapturaFiscal = z.infer<typeof CanalCapturaFiscalEnum>;

export const StatusSefazDocumentoEnum = z.enum([
  'resumo_dfe',
  'xml_completo',
  'em_processamento',
  'autorizada',
  'cancelada',
  'rejeitada',
  'denegada',
]);
export type StatusSefazDocumento = z.infer<typeof StatusSefazDocumentoEnum>;

export const StatusManifestacaoDfeEnum = z.enum([
  'sem_manifestacao',
  'ciencia',
  'confirmada',
  'desconhecida',
  'operacao_nao_realizada',
]);
export type StatusManifestacaoDfe = z.infer<typeof StatusManifestacaoDfeEnum>;

export const StatusTriagemDocumentoEnum = z.enum([
  'aguardando_xml_completo',
  'aguardando_confirmacao',
  'processada',
  'ignorada',
  'erro',
]);
export type StatusTriagemDocumento = z.infer<typeof StatusTriagemDocumentoEnum>;

export const TipoEventoRebanhoEnum = z.enum([
  'nascimento',
  'morte_perda',
  'compra',
  'venda',
  'mudanca_era',
  'declaracao_adapec',
  'ajuste_contagem',
]);
export type TipoEventoRebanho = z.infer<typeof TipoEventoRebanhoEnum>;

export const CategoriaEraRebanhoEnum = z.enum([
  'bezerro',
  'bezerra',
  'garrote',
  'novilha',
  'boi_magro',
  'boi_gordo',
  'vaca',
  'touro',
]);
export type CategoriaEraRebanho = z.infer<typeof CategoriaEraRebanhoEnum>;

// =============================================================================
// Etapa 8: Conciliação Bancária Rural (BB, Sicredi, Sicoob) & Contratos/Barter
// =============================================================================
export const TipoTransacaoExtratoEnum = z.enum(['credito', 'debito']);
export type TipoTransacaoExtrato = z.infer<typeof TipoTransacaoExtratoEnum>;

export const BancoRuralHomologadoEnum = z.enum([
  'banco_do_brasil',
  'sicredi',
  'sicoob',
  'outro',
]);
export type BancoRuralHomologado = z.infer<typeof BancoRuralHomologadoEnum>;

export const StatusConciliacaoItemEnum = z.enum(['pendente', 'conciliado', 'ignorado']);
export type StatusConciliacaoItem = z.infer<typeof StatusConciliacaoItemEnum>;

export const TipoContratoBarterEnum = z.enum([
  'venda_futura_graos',
  'trava_arroba_boi',
  'barter_insumo_soja',
  'barter_insumo_milho',
  'outro',
]);
export type TipoContratoBarter = z.infer<typeof TipoContratoBarterEnum>;

export const StatusContratoBarterEnum = z.enum(['ativo', 'liquidado', 'cancelado']);
export type StatusContratoBarter = z.infer<typeof StatusContratoBarterEnum>;

// =============================================================================
// Etapa 9 / Lançamento SaaS: Roles Globais, Assinaturas Mercado Pago & 2FA TOTP
// =============================================================================
export const UserRoleEnum = z.enum(['user', 'super_admin']);
export type UserRole = z.infer<typeof UserRoleEnum>;

export const SubscriptionStatusEnum = z.enum([
  'trialing',
  'active',
  'past_due',
  'canceled',
  'expired',
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusEnum>;

export const PlanoAssinaturaEnum = z.enum(['essencial', 'gestao', 'enterprise']);
export type PlanoAssinatura = z.infer<typeof PlanoAssinaturaEnum>;


