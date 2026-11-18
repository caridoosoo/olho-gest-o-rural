import { randomInt, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { encryptSecretVault } from '@olho/database';
import {
  type ArquivoLcdprResult,
  type ExtractedFieldCardDraft,
  type NormalizedInboundEmail,
  type ParsedNfeDocument,
  type ParsedNfeItem,
  buildDemoSandboxNfeXmls,
  calcularJanelaSegurancaSefazDfe,
  calcularPosicaoContratosBarter,
  conciliarExtratoComParcelas,
  createFieldMultimodalExtractor,
  gerarArquivoLcdprTxt,
  gerarOfxExemploRural,
  inspectCertificatePfxBase64,
  parseExtratoBancarioRural,
  parseNfeXml,
  prepararReceitaProntaNfpe,
  resolveFiscalGatewayAdapter,
} from '@olho/fiscal-engine';
import {
  CATEGORIAS_PADRAO_OLHO,
  CATEGORIA_IDS,
  CapturaMultimodalSchema,
  type AmbienteSefaz,
  type BancoRuralHomologado,
  type CanalCapturaFiscal,
  type CapturaMultimodalInput,
  type ConciliarLoteInput,
  ConsumoEstoqueCampoSchema,
  type ConsumoEstoqueCampoInput,
  type ContratoProducaoBarterCreateInput,
  type EmitirNfpeRapidaInput,
  type ExportarLcdprQueryInput,
  type ImportarExtratoInput,
  LancamentoFinanceiroCreateSchema,
  type LancamentoFinanceiroCreateInput,
  MovimentacaoRebanhoCreateSchema,
  type MovimentacaoRebanhoCreateInput,
  NotaConfirmar1ToqueSchema,
  type NotaConfirmar1ToqueInput,
  type OfflineMutationEnvelope,
  type OnboardingCreateInput,
  ParcelaBaixarSchema,
  type ParcelaBaixarInput,
  type PapelMembroTenant,
  type ParticipanteExploracaoInput,
  type PlanoAssinatura,
  type PropriedadeUpdateConfigInput,
  type SincronizarAdapecInput,
  type SincronizarSefazDfeInput,
  type StatusContratoBarter,
  type StatusTriagemDocumento,
  type SubscriptionStatus,
  type TipoExploracaoImovel,
  type UploadCertificadoA1Input,
  type WhatsappWebhookPayloadInput,
  calcularLiquidoParcela,
  slugifyEmailInboundFazenda,
} from '@olho/shared';
import {
  type AuthPrincipal,
  type AuthVerifierPort,
  type ResolvedAuthSession,
  type TenantMemberContext,
  assertCanReadProperty,
  assertCanWriteProperty,
  assertIsSuperAdmin,
  assertIsTenantOwner,
  isMasterAdminEmail,
  parseBearerAndImpersonation,
} from '../auth/auth-context.js';
import {
  AppError,
  forbiddenOrNotFoundError,
  forbiddenPropertyError,
  forbiddenRoleError,
  lgpdSupportAccessRevokedError,
  subscriptionReadOnlyError,
  unauthorizedError,
} from '../errors.js';
import {
  buildTotpQrCodeSvgDataUrl,
  buildTotpUri,
  computeSubscriptionDaysRemaining,
  generateTotpSecretBase32,
  isSubscriptionWriteAllowed,
  verifyTotpCode,
} from '../services/totp-and-billing.helpers.js';
import {
  calcularPainelCustosOperacionais,
  resolveEstoqueMinimoEfetivo,
} from '../services/custos-operacionais.helpers.js';
import {
  agregarEspelhoPorEra,
  gerarChaveNfpe44Digitos,
} from '../services/rebanho-lcdpr.helpers.js';
import type {
  AdminAccountSummaryDto,
  AdminAuditLogDto,
  AdminImpersonationSessionDto,
  CapturaMultimodalResultDto,
  CentroOperacionalDto,
  CertificadoFiscalPublicoDto,
  ConfirmarConciliacaoLoteResultDto,
  ConfirmarNota1ToqueResultDto,
  ConsumoEstoqueResultDto,
  ContaCaixaDto,
  ContratoBarterDto,
  EmitirNfpeRapidaResultDto,
  EspelhoRebanhoPropriedadeDto,
  ImportarExtratoResultDto,
  InboundEmailProcessResultDto,
  IngerirNotaResultDto,
  InsumoEstoqueDto,
  ItemExtratoPersistidoDto,
  LancamentoCreatedDto,
  LimparDemonstracaoResultDto,
  MovimentacaoRebanhoDto,
  NotaCard1ToqueDto,
  OlhoRepository,
  OnboardingResultDto,
  PainelContratosBarterDto,
  PainelCustosOperacionaisDto,
  ParcelaDto,
  PropriedadeSummaryDto,
  ResumoCaixaPropriedadeDto,
  SincronizarSefazDfeResultDto,
  StatusFiscalPropriedadeDto,
  SubscriptionSummaryDto,
  SyncMutationItemResult,
  WhatsappWebhookProcessResultDto,
} from './olho.repository.js';

interface StoredPropriedade extends PropriedadeSummaryDto {
  participacaoTitularPct: number;
  tipoExploracao: TipoExploracaoImovel;
  participantesExploracao: ParticipanteExploracaoInput[];
  proximoNumeroNfpe: number;
  cpfCnpjTitular?: string | null;
  createdAtIso?: string;
}

interface StoredMfaTotpFactor {
  factorId: string;
  usuarioId: string;
  friendlyName: string;
  secretBase32: string;
  otpauthUri: string;
  qrCodeSvgDataUrl: string;
  status: 'unverified' | 'verified';
  createdAt: string;
}

interface StoredSubscription {
  id: string;
  tenantId: string;
  planName: PlanoAssinatura;
  status: SubscriptionStatus;
  trialEndsAt: string;
  currentPeriodEnd: string | null;
  mpPreapprovalId: string | null;
  mpPayerId: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StoredMovimentacaoRebanho extends MovimentacaoRebanhoDto {
  tenantId: string;
}

interface StoredOtpChallenge {
  codigo: string;
  expiraEmMs: number;
  tentativasErradas: number;
}

interface StoredLocalAccount {
  usuarioId: string;
  email: string;
  nomeCompleto: string;
  saltHex: string;
  senhaHashHex: string;
}

interface StoredNota extends NotaCard1ToqueDto {
  naturezaSugerida?: 'despesa' | 'receita';
  duplicatas: Array<{ numeroParcela: number; dataVencimento: string; valorParcela: number }>;
  itens: ParsedNfeItem[];
}

interface StoredCertificadoFiscal extends CertificadoFiscalPublicoDto {
  tenantId: string;
  propriedadeId: string;
  senhaCifradaVault: string;
  gatewayExternalId: string;
}

interface StoredConectorSefaz {
  propriedadeId: string;
  tenantId: string;
  status: 'ativo' | 'pausado' | 'aguardando_janela_sefaz' | 'erro_autenticacao';
  ultimoNsu: string;
  maxNsu: string | null;
  proximaConsultaPermitidaEm: string | null;
  ultimaExecucaoEm: string | null;
}

interface StoredLancamento {
  id: string;
  tenantId: string;
  propriedadeId: string;
  natureza: 'despesa' | 'receita' | 'transferencia_interna';
  categoriaId: string;
  parceiroId: string | null;
  centroOperacionalId: string | null;
  documentoFiscalId: string | null;
  descricao: string;
  dataCompetencia: string;
  valorTotal: number;
  compoeLcdpr: boolean;
  clientMutationId: string | null;
}

interface StoredParcela extends ParcelaDto {
  tenantId: string;
}

interface StoredInsumo extends InsumoEstoqueDto {
  tenantId: string;
}

interface StoredExtratoItem {
  id: string;
  tenantId: string;
  propriedadeId: string;
  contaCaixaId: string;
  bancoOrigem: BancoRuralHomologado;
  fitId: string;
  dataTransacao: string;
  tipoTransacao: 'credito' | 'debito';
  valor: number;
  memo: string;
  documentoReferencia: string | null;
  statusConciliacao: 'pendente' | 'conciliado' | 'ignorado';
  parcelaVinculadaId: string | null;
  lancamentoGeradoId: string | null;
}

interface StoredContratoBarter extends ContratoBarterDto {
  tenantId: string;
}

/**
 * Repositório Transacional com Isolamento Estrito RLS em Memória + Verificador de Tokens de Teste.
 * Reproduz fielmente todas as travas de segurança do PostgreSQL/Supabase (Tenant Isolation,
 * Property-Scope Isolation, Contador Read-Only, Deduplicação 44d e Idempotência Offline).
 */
export class InMemoryRlsRepository implements OlhoRepository, AuthVerifierPort {
  private readonly tokens = new Map<string, AuthPrincipal>();
  private readonly membershipsByUser = new Map<string, TenantMemberContext[]>();
  private readonly propriedades = new Map<string, StoredPropriedade>();
  private readonly contasCaixa = new Map<string, ContaCaixaDto>();
  private readonly centrosOperacionais = new Map<string, CentroOperacionalDto>();
  private readonly parceiroCategoriaPadrao = new Map<string, string>(); // `${tenantId}:${doc}` -> categoriaId
  private readonly notas = new Map<string, StoredNota>();
  private readonly lancamentos = new Map<string, StoredLancamento>();
  private readonly parcelas = new Map<string, StoredParcela>();
  private readonly insumos = new Map<string, StoredInsumo>();
  private readonly movimentacoesRebanho = new Map<string, StoredMovimentacaoRebanho>();
  private readonly inboundMessageIds = new Set<string>();
  private readonly whatsappMessageIds = new Set<string>();
  private readonly whatsappToUserId = new Map<string, string>();
  private readonly certificadosByProp = new Map<string, StoredCertificadoFiscal>();
  private readonly conectoresSefazByProp = new Map<string, StoredConectorSefaz>();
  private readonly consumosByMutationId = new Map<
    string,
    { tenantId: string; result: ConsumoEstoqueResultDto }
  >();
  private readonly otpChallenges = new Map<string, StoredOtpChallenge>();
  private readonly localUsersByIdentity = new Map<string, AuthPrincipal>();
  private readonly localPasswordAccounts = new Map<string, StoredLocalAccount>();
  private readonly offlineMutationsLog = new Map<
    string,
    { tenantId: string; entidadeId?: string }
  >();
  private readonly extratosBancarios = new Map<string, StoredExtratoItem>();
  private readonly contratosBarter = new Map<string, StoredContratoBarter>();
  private readonly subscriptionsByTenant = new Map<string, StoredSubscription>();
  private readonly tenantAllowSupportAccess = new Map<string, boolean>();
  private readonly adminAuditLogs: AdminAuditLogDto[] = [];
  private readonly mfaFactorsByUser = new Map<string, StoredMfaTotpFactor[]>();

  public enrollLocalMfaTotp(
    principal: AuthPrincipal,
    friendlyName = 'Autenticador OLHO Cabine',
  ): {
    factorId: string;
    friendlyName: string;
    secret: string;
    otpauthUri: string;
    qrCodeSvgDataUrl: string;
    devTotpCodePreview: string;
  } {
    const secret = generateTotpSecretBase32();
    const otpauthUri = buildTotpUri({
      secret,
      accountEmail: principal.email ?? 'produtor@olho.agro',
    });
    const qrCodeSvgDataUrl = buildTotpQrCodeSvgDataUrl(otpauthUri, secret);
    const factorId = randomUUID();
    const factors = this.mfaFactorsByUser.get(principal.usuarioId) ?? [];
    factors.push({
      factorId,
      usuarioId: principal.usuarioId,
      friendlyName,
      secretBase32: secret,
      otpauthUri,
      qrCodeSvgDataUrl,
      status: 'unverified',
      createdAt: new Date().toISOString(),
    });
    this.mfaFactorsByUser.set(principal.usuarioId, factors);
    return {
      factorId,
      friendlyName,
      secret,
      otpauthUri,
      qrCodeSvgDataUrl,
      devTotpCodePreview: verifyTotpCode(secret, '000000') ? '000000' : '',
    };
  }

  public verifyLocalMfaTotp(
    principal: AuthPrincipal,
    factorId: string,
    codigoTotp: string,
  ): { verified: true; factorId: string; assuranceLevel: 'aal2' } {
    const factors = this.mfaFactorsByUser.get(principal.usuarioId) ?? [];
    const target = factors.find((f) => f.factorId === factorId) ?? factors[factors.length - 1];
    if (!target) {
      throw new AppError(400, 'MFA_INVALID_CODE', 'Nenhum fator TOTP pendente encontrado.');
    }
    const isValid = verifyTotpCode(target.secretBase32, codigoTotp);
    if (!isValid) {
      throw new AppError(
        400,
        'MFA_INVALID_CODE',
        'Código de 6 dígitos do App Autenticador inválido ou expirado.',
      );
    }
    target.status = 'verified';
    principal.mfaEnabled = true;
    return { verified: true, factorId: target.factorId, assuranceLevel: 'aal2' };
  }

  public unenrollLocalMfaTotp(principal: AuthPrincipal, factorId: string): { removed: true } {
    const factors = this.mfaFactorsByUser.get(principal.usuarioId) ?? [];
    const remaining = factors.filter((f) => f.factorId !== factorId);
    this.mfaFactorsByUser.set(principal.usuarioId, remaining);
    principal.mfaEnabled = remaining.some((f) => f.status === 'verified');
    return { removed: true };
  }

  public getLocalMfaFactors(usuarioId: string): Array<{
    factorId: string;
    friendlyName: string;
    status: 'unverified' | 'verified';
    createdAt: string;
  }> {
    return (this.mfaFactorsByUser.get(usuarioId) ?? []).map((f) => ({
      factorId: f.factorId,
      friendlyName: f.friendlyName,
      status: f.status,
      createdAt: f.createdAt,
    }));
  }

  public getVerifiedTotpSecretForUser(usuarioId: string): { factorId: string; secretBase32: string } | null {
    const verified = (this.mfaFactorsByUser.get(usuarioId) ?? []).find(
      (f) => f.status === 'verified',
    );
    if (!verified) return null;
    return { factorId: verified.factorId, secretBase32: verified.secretBase32 };
  }

  public requestLocalOtp(identificadorRaw: string): { codigoOtp: string; expiraEmSegundos: number } {
    const key = identificadorRaw.trim().toLowerCase();
    const codigoOtp = String(randomInt(100000, 999999));
    this.otpChallenges.set(key, {
      codigo: codigoOtp,
      expiraEmMs: Date.now() + 10 * 60 * 1000,
      tentativasErradas: 0,
    });
    return { codigoOtp, expiraEmSegundos: 600 };
  }

  public verifyLocalOtp(
    identificadorRaw: string,
    codigoInformado: string,
  ): { accessToken: string; usuarioId: string; identificador: string } {
    const key = identificadorRaw.trim().toLowerCase();
    const ch = this.otpChallenges.get(key);
    if (!ch || Date.now() > ch.expiraEmMs || ch.tentativasErradas >= 5) {
      this.otpChallenges.delete(key);
      throw unauthorizedError('Código expirado ou inválido. Solicite um novo código de 6 dígitos.');
    }

    const expectedBuf = Buffer.from(ch.codigo, 'utf8');
    const actualBuf = Buffer.from(codigoInformado.trim(), 'utf8');
    if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
      ch.tentativasErradas++;
      throw unauthorizedError('Código de 6 dígitos incorreto. Confira os números e tente novamente.');
    }

    this.otpChallenges.delete(key);
    let principal = this.localUsersByIdentity.get(key);
    if (!principal) {
      principal = {
        usuarioId: randomUUID(),
        email: key.includes('@') ? key : `${key.replace(/\D/g, '')}@campo.olho.agro`,
        nomeCompleto: 'Produtor Rural OLHO',
      };
      this.localUsersByIdentity.set(key, principal);
    }

    const token = `otp_${randomUUID().replace(/-/g, '')}`;
    this.tokens.set(token, principal);
    return { accessToken: token, usuarioId: principal.usuarioId, identificador: key };
  }

  public loginOrRegisterLocalPassword(params: {
    email: string;
    senha: string;
    nomeProdutor?: string;
  }): { accessToken: string; usuarioId: string; novoCadastro: boolean } {
    const key = params.email.trim().toLowerCase();
    const senhaNormalizada = params.senha.trim();
    if (senhaNormalizada.length < 6) {
      throw unauthorizedError('A senha deve ter pelo menos 6 caracteres.');
    }

    const existing = this.localPasswordAccounts.get(key);
    if (!existing) {
      const saltHex = randomUUID().replace(/-/g, '');
      const hashHex = scryptSync(senhaNormalizada, saltHex, 32).toString('hex');
      const usuarioId = this.localUsersByIdentity.get(key)?.usuarioId ?? randomUUID();
      const nomeCompleto = params.nomeProdutor?.trim() || 'Produtor Rural OLHO';
      const acc: StoredLocalAccount = {
        usuarioId,
        email: key,
        nomeCompleto,
        saltHex,
        senhaHashHex: hashHex,
      };
      this.localPasswordAccounts.set(key, acc);
      const principal: AuthPrincipal = {
        usuarioId,
        email: key,
        nomeCompleto,
        role: isMasterAdminEmail(key) ? 'super_admin' : 'user',
      };
      this.localUsersByIdentity.set(key, principal);
      const token = `pwd_${randomUUID().replace(/-/g, '')}`;
      this.tokens.set(token, principal);
      return { accessToken: token, usuarioId, novoCadastro: true };
    }

    const candidateBuf = scryptSync(senhaNormalizada, existing.saltHex, 32);
    const storedBuf = Buffer.from(existing.senhaHashHex, 'hex');
    if (candidateBuf.length !== storedBuf.length || !timingSafeEqual(candidateBuf, storedBuf)) {
      throw unauthorizedError('Senha incorreta para este e-mail.');
    }

    const verifiedFactor = this.getVerifiedTotpSecretForUser(existing.usuarioId);
    const principal: AuthPrincipal = {
      usuarioId: existing.usuarioId,
      email: existing.email,
      nomeCompleto: existing.nomeCompleto,
      role: isMasterAdminEmail(existing.email) ? 'super_admin' : 'user',
      mfaEnabled: Boolean(verifiedFactor),
    };
    const token = `pwd_${randomUUID().replace(/-/g, '')}`;
    this.tokens.set(token, principal);
    return { accessToken: token, usuarioId: existing.usuarioId, novoCadastro: false };
  }

  /** Registra um usuário e token para testes automatizados / Red-Team AppSec */
  public registerTestToken(
    token: string,
    principal: AuthPrincipal,
    membership?: Omit<TenantMemberContext, 'usuarioId'> | null,
  ): void {
    const enrichedPrincipal: AuthPrincipal = {
      ...principal,
      role: principal.role ?? (isMasterAdminEmail(principal.email) ? 'super_admin' : 'user'),
    };
    this.tokens.set(token, enrichedPrincipal);
    if ( enrichedPrincipal.email ) {
      this.localUsersByIdentity.set(enrichedPrincipal.email.toLowerCase(), enrichedPrincipal);
    }
    if (membership) {
      const list = this.membershipsByUser.get(principal.usuarioId) ?? [];
      list.push({
        usuarioId: principal.usuarioId,
        ...membership,
      });
      this.membershipsByUser.set(principal.usuarioId, list);
    }
  }

  public addMemberToTenant(params: {
    token: string;
    usuarioId: string;
    tenantId: string;
    papel: PapelMembroTenant;
    propriedadesPermitidasIds: string[] | null;
  }): void {
    this.tokens.set(params.token, { usuarioId: params.usuarioId });
    const list = this.membershipsByUser.get(params.usuarioId) ?? [];
    list.push({
      usuarioId: params.usuarioId,
      tenantId: params.tenantId,
      papel: params.papel,
      propriedadesPermitidasIds: params.propriedadesPermitidasIds,
    });
    this.membershipsByUser.set(params.usuarioId, list);
  }

  async verifyBearerHeader(
    authorizationHeader: string | undefined,
    preferredTenantId?: string,
  ): Promise<ResolvedAuthSession> {
    const { token, targetTenantId } = parseBearerAndImpersonation(
      authorizationHeader,
      preferredTenantId,
    );
    const rawPrincipal = this.tokens.get(token);
    if (!rawPrincipal) {
      throw unauthorizedError('Token JWT inválido ou não reconhecido.');
    }
    const principal: AuthPrincipal = {
      ...rawPrincipal,
      rawAccessToken: rawPrincipal.rawAccessToken ?? token,
    };

    const isSuper = principal.role === 'super_admin' || isMasterAdminEmail(principal.email);
    const list = this.membershipsByUser.get(principal.usuarioId) ?? [];
    const membership = targetTenantId
      ? (list.find((m) => m.tenantId === targetTenantId) ?? null)
      : (list[0] ?? null);

    if (!membership && targetTenantId && isSuper) {
      const hasTenant = [...this.propriedades.values()].some(
        (p) => p.tenantId === targetTenantId,
      );
      if (!hasTenant) {
        throw forbiddenPropertyError('Conta/fazenda solicitada para suporte não encontrada.');
      }
      const allow = this.tenantAllowSupportAccess.get(targetTenantId) ?? true;
      if (!allow) {
        throw lgpdSupportAccessRevokedError();
      }
      return {
        principal,
        membership: {
          usuarioId: principal.usuarioId,
          tenantId: targetTenantId,
          papel: 'proprietario',
          propriedadesPermitidasIds: null,
          rawAccessToken: token,
          isSuperAdminImpersonating: true,
        },
      };
    }

    return { principal, membership };
  }

  private ensureSubscriptionForTenant(tenantId: string): StoredSubscription {
    let sub = this.subscriptionsByTenant.get(tenantId);
    if (!sub) {
      const now = new Date();
      const trialEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString();
      sub = {
        id: randomUUID(),
        tenantId,
        planName: 'essencial',
        status: 'trialing',
        trialEndsAt: trialEnd,
        currentPeriodEnd: trialEnd,
        mpPreapprovalId: null,
        mpPayerId: null,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      this.subscriptionsByTenant.set(tenantId, sub);
    }
    return sub;
  }

  public setTenantSubscriptionForTest(
    tenantId: string,
    patch: Partial<Pick<StoredSubscription, 'status' | 'trialEndsAt' | 'currentPeriodEnd' | 'mpPreapprovalId' | 'planName'>>,
  ): SubscriptionSummaryDto {
    const sub = this.ensureSubscriptionForTenant(tenantId);
    if (patch.status !== undefined) sub.status = patch.status;
    if (patch.trialEndsAt !== undefined) sub.trialEndsAt = patch.trialEndsAt;
    if (patch.currentPeriodEnd !== undefined) sub.currentPeriodEnd = patch.currentPeriodEnd;
    if (patch.mpPreapprovalId !== undefined) sub.mpPreapprovalId = patch.mpPreapprovalId;
    if (patch.planName !== undefined) sub.planName = patch.planName;
    sub.updatedAt = new Date().toISOString();
    return this.toSubscriptionDto(sub);
  }

  private toSubscriptionDto(sub: StoredSubscription): SubscriptionSummaryDto {
    const writeAllowed = isSubscriptionWriteAllowed({
      status: sub.status,
      trialEndsAt: sub.trialEndsAt,
      currentPeriodEnd: sub.currentPeriodEnd,
    });
    const daysRemaining = computeSubscriptionDaysRemaining(sub.trialEndsAt);
    const effectiveStatus: SubscriptionStatus =
      sub.status === 'trialing' && !writeAllowed ? 'expired' : sub.status;
    return {
      id: sub.id,
      tenantId: sub.tenantId,
      planName: sub.planName,
      status: effectiveStatus,
      trialEndsAt: sub.trialEndsAt,
      currentPeriodEnd: sub.currentPeriodEnd,
      mpPreapprovalId: sub.mpPreapprovalId,
      mpPayerId: sub.mpPayerId,
      daysRemaining,
      isReadOnly: !writeAllowed,
    };
  }

  private assertTenantSubscriptionWriteAccess(tenantId: string): void {
    const sub = this.ensureSubscriptionForTenant(tenantId);
    const allowed = isSubscriptionWriteAllowed({
      status: sub.status,
      trialEndsAt: sub.trialEndsAt,
      currentPeriodEnd: sub.currentPeriodEnd,
    });
    if (!allowed) {
      throw subscriptionReadOnlyError();
    }
  }

  private assertSecondaryReferencesBelongToTenant(
    member: TenantMemberContext,
    propriedadeId: string,
    refs: {
      centroOperacionalId?: string | null;
      contaCaixaId?: string | null;
      contaDestinoSuprimentoId?: string | null;
    },
  ): void {
    if (refs.centroOperacionalId) {
      const centro = this.centrosOperacionais.get(refs.centroOperacionalId);
      if (
        !centro ||
        centro.tenantId !== member.tenantId ||
        centro.propriedadeId !== propriedadeId
      ) {
        throw forbiddenOrNotFoundError(
          'Centro operacional inválido ou pertencente a outra propriedade/organização (bloqueio BOLA/IDOR).',
        );
      }
    }

    for (const contaId of [refs.contaCaixaId, refs.contaDestinoSuprimentoId]) {
      if (!contaId) continue;
      const conta = this.contasCaixa.get(contaId);
      if (
        !conta ||
        conta.tenantId !== member.tenantId ||
        (conta.propriedadeId !== null && conta.propriedadeId !== propriedadeId)
      ) {
        throw forbiddenOrNotFoundError(
          'Conta caixa inválida ou pertencente a outra organização (bloqueio BOLA/IDOR).',
        );
      }
    }
  }

  private computeSaldoConta(conta: ContaCaixaDto): number {
    let saldo = conta.saldoInicial;
    for (const p of this.parcelas.values()) {
      if (p.tenantId !== conta.tenantId || p.status !== 'pago') continue;
      const lanc = this.lancamentos.get(p.lancamentoId);
      if (!lanc) continue;
      const valorEfetivo = p.valorPago ?? p.valorParcela;

      if (lanc.natureza === 'receita' && p.contaCaixaId === conta.id) {
        saldo += valorEfetivo;
      } else if (lanc.natureza === 'despesa' && p.contaCaixaId === conta.id) {
        saldo -= valorEfetivo;
      } else if (lanc.natureza === 'transferencia_interna') {
        if (p.contaCaixaId === conta.id) saldo -= valorEfetivo;
        if (p.contaDestinoSuprimentoId === conta.id) saldo += valorEfetivo;
      }
    }
    return Math.round(saldo * 100) / 100;
  }

  private ensureUniqueSlug(baseSlug: string): string {
    const existingSlugs = new Set(
      [...this.propriedades.values()].map((p) => p.emailInboundSlug),
    );
    if (!existingSlugs.has(baseSlug)) return baseSlug;
    return `${baseSlug}-${randomUUID().slice(0, 6)}`;
  }

  private storeParsedNotaInternal(params: {
    tenantId: string;
    propriedadeId: string;
    parsed: ParsedNfeDocument;
    canalCaptura: CanalCapturaFiscal;
  }): IngerirNotaResultDto {
    // Trava matemática de deduplicação 44 dígitos por tenant_id
    for (const existing of this.notas.values()) {
      if (
        existing.tenantId === params.tenantId &&
        existing.chaveAcesso &&
        existing.chaveAcesso === params.parsed.chaveAcesso
      ) {
        return { deduplicada: true, nota: existing };
      }
    }

    const learnedCat =
      this.parceiroCategoriaPadrao.get(
        `${params.tenantId}:${params.parsed.emitente.documento}`,
      ) ?? params.parsed.categoriaPrincipalSugeridaId;

    const catMeta = CATEGORIAS_PADRAO_OLHO.find((c) => c.id === learnedCat);
    const id = randomUUID();
    const stored: StoredNota = {
      id,
      tenantId: params.tenantId,
      propriedadeId: params.propriedadeId,
      chaveAcesso: params.parsed.chaveAcesso,
      numeroNota: params.parsed.numeroNota,
      serie: params.parsed.serie,
      dataEmissao: params.parsed.dataEmissao,
      emitenteNome:
        params.parsed.emitente.nomeFantasia ?? params.parsed.emitente.nomeRazaoSocial,
      emitenteDocumento: params.parsed.emitente.documento,
      valorTotal: params.parsed.valores.valorTotal,
      statusTriagem: 'aguardando_confirmacao',
      canalCaptura: params.canalCaptura,
      categoriaPrincipalSugeridaId: learnedCat,
      resumoAmigavel: {
        ...params.parsed.resumoAmigavel,
        categoriaPrincipalNome:
          catMeta?.nomeExibicao ?? params.parsed.resumoAmigavel.categoriaPrincipalNome,
      },
      duplicatas: params.parsed.duplicatas.map((d) => ({
        numeroParcela: d.numeroParcela,
        dataVencimento: d.dataVencimento,
        valorParcela: d.valorParcela,
      })),
      itens: params.parsed.itens,
    };

    this.notas.set(id, stored);
    const { duplicatas: _d, itens: _i, naturezaSugerida: _ns, ...publicCard } = stored;
    return { deduplicada: false, nota: publicCard };
  }

  async executarOnboarding(
    principal: AuthPrincipal,
    input: OnboardingCreateInput,
    inboundDomain: string,
  ): Promise<OnboardingResultDto> {
    const tenantId = randomUUID();
    const propriedadeId = randomUUID();
    const slug = this.ensureUniqueSlug(
      input.emailInboundSlug ?? slugifyEmailInboundFazenda(input.nomePropriedade),
    );

    const list = this.membershipsByUser.get(principal.usuarioId) ?? [];
    list.unshift({
      usuarioId: principal.usuarioId,
      tenantId,
      papel: 'proprietario',
      propriedadesPermitidasIds: null,
    });
    this.membershipsByUser.set(principal.usuarioId, list);

    const allowSupport = input.allowSupportAccess ?? true;
    this.tenantAllowSupportAccess.set(tenantId, allowSupport);
    this.ensureSubscriptionForTenant(tenantId);

    const prop: StoredPropriedade = {
      id: propriedadeId,
      tenantId,
      nome: input.nomePropriedade,
      municipio: input.municipio ?? null,
      uf: input.uf,
      areaTotalHa: input.areaTotalHa ?? (input.criarFazendaModelo ? 450 : null),
      perfilProdutivo: input.perfilProdutivo,
      modoInterface: input.modoInterface,
      emailInboundSlug: slug,
      emailInboundEndereco: `${slug}@${inboundDomain}`,
      modeloDemonstracao: input.criarFazendaModelo,
      estoqueAtivo: input.modoInterface === 'completo',
      estoqueConferenciaInicialPendente: true,
      allowSupportAccess: allowSupport,
      participacaoTitularPct: input.participacaoTitularPct,
      tipoExploracao: input.tipoExploracao,
      participantesExploracao: input.participantesExploracao,
      proximoNumeroNfpe: 101,
      cpfCnpjTitular: input.cpfCnpjTitular ?? null,
      createdAtIso: new Date().toISOString(),
    };
    this.propriedades.set(propriedadeId, prop);

    const saldoBanco = input.criarFazendaModelo ? 45_000 : 0;
    const saldoSuprimento = input.criarFazendaModelo ? 1_500 : 0;

    const contaBanco: ContaCaixaDto = {
      id: randomUUID(),
      tenantId,
      propriedadeId,
      nome: 'Conta Banco Principal',
      tipo: 'banco',
      saldoInicial: saldoBanco,
      saldoAtualEstimado: saldoBanco,
    };
    const contaSuprimento: ContaCaixaDto = {
      id: randomUUID(),
      tenantId,
      propriedadeId,
      nome: 'Caixa na Mão do Gerente/Vaqueiro',
      tipo: 'suprimento_caixa',
      saldoInicial: saldoSuprimento,
      saldoAtualEstimado: saldoSuprimento,
    };
    this.contasCaixa.set(contaBanco.id, contaBanco);
    this.contasCaixa.set(contaSuprimento.id, contaSuprimento);

    const centrosCriados: CentroOperacionalDto[] = [];
    const notasDemo: NotaCard1ToqueDto[] = [];

    if (input.criarFazendaModelo) {
      const c1: CentroOperacionalDto = {
        id: randomUUID(),
        tenantId,
        propriedadeId,
        tipo: input.perfilProdutivo === 'lavoura' ? 'talhao_lavoura' : 'pasto',
        nome: input.perfilProdutivo === 'lavoura' ? 'Talhão Sede 01' : 'Pasto Mombaça 01',
        areaHa: 48,
      };
      const c2: CentroOperacionalDto = {
        id: randomUUID(),
        tenantId,
        propriedadeId,
        tipo: 'maquina_implemento',
        nome: 'Trator MF 292',
        areaHa: null,
      };
      this.centrosOperacionais.set(c1.id, c1);
      this.centrosOperacionais.set(c2.id, c2);
      centrosCriados.push(c1, c2);

      const hojeData = new Date().toISOString().slice(0, 10);

      // Despesa 1: Diesel Trator MF 292 (R$ 2.840,00 - 72%)
      const lDieselId = randomUUID();
      this.lancamentos.set(lDieselId, {
        id: lDieselId,
        tenantId,
        propriedadeId,
        natureza: 'despesa',
        categoriaId: CATEGORIA_IDS.COMBUSTIVEIS_LUBRIFICANTES,
        parceiroId: null,
        centroOperacionalId: c2.id,
        documentoFiscalId: null,
        descricao: 'Abastecimento Diesel S10 • Trator MF 292',
        dataCompetencia: hojeData,
        valorTotal: 2840,
        compoeLcdpr: true,
        clientMutationId: null,
      });
      const pDieselId = randomUUID();
      this.parcelas.set(pDieselId, {
        id: pDieselId,
        tenantId,
        propriedadeId,
        lancamentoId: lDieselId,
        numeroParcela: 1,
        totalParcelas: 1,
        dataVencimento: hojeData,
        dataPagamento: hojeData,
        valorParcela: 2840,
        jurosMulta: 0,
        desconto: 0,
        valorRetencaoImposto: 0,
        valorPago: 2840,
        status: 'pago',
        contaCaixaId: contaBanco.id,
        contaDestinoSuprimentoId: null,
      });

      // Despesa 2: Manutenção e Peças Trator MF 292 (R$ 1.100,00 - 28%)
      const lPecasId = randomUUID();
      this.lancamentos.set(lPecasId, {
        id: lPecasId,
        tenantId,
        propriedadeId,
        natureza: 'despesa',
        categoriaId: CATEGORIA_IDS.MAQUINAS_PECAS_CONSERTO,
        parceiroId: null,
        centroOperacionalId: c2.id,
        documentoFiscalId: null,
        descricao: 'Revisão e filtros • Trator MF 292',
        dataCompetencia: hojeData,
        valorTotal: 1100,
        compoeLcdpr: true,
        clientMutationId: null,
      });
      const pPecasId = randomUUID();
      this.parcelas.set(pPecasId, {
        id: pPecasId,
        tenantId,
        propriedadeId,
        lancamentoId: lPecasId,
        numeroParcela: 1,
        totalParcelas: 1,
        dataVencimento: hojeData,
        dataPagamento: hojeData,
        valorParcela: 1100,
        jurosMulta: 0,
        desconto: 0,
        valorRetencaoImposto: 0,
        valorPago: 1100,
        status: 'pago',
        contaCaixaId: contaBanco.id,
        contaDestinoSuprimentoId: null,
      });

      // Despesa 3: Adubação e Reforma Pasto Mombaça 01 (R$ 3.450,00 -> R$ 71,88/ha)
      const lPastoId = randomUUID();
      this.lancamentos.set(lPastoId, {
        id: lPastoId,
        tenantId,
        propriedadeId,
        natureza: 'despesa',
        categoriaId: CATEGORIA_IDS.PASTAGENS_REFORMA,
        parceiroId: null,
        centroOperacionalId: c1.id,
        documentoFiscalId: null,
        descricao: 'Adubação de manutenção • Pasto Mombaça 01 (48 ha)',
        dataCompetencia: hojeData,
        valorTotal: 3450,
        compoeLcdpr: true,
        clientMutationId: null,
      });
      const pPastoId = randomUUID();
      this.parcelas.set(pPastoId, {
        id: pPastoId,
        tenantId,
        propriedadeId,
        lancamentoId: lPastoId,
        numeroParcela: 1,
        totalParcelas: 1,
        dataVencimento: hojeData,
        dataPagamento: hojeData,
        valorParcela: 3450,
        jurosMulta: 0,
        desconto: 0,
        valorRetencaoImposto: 0,
        valorPago: 3450,
        status: 'pago',
        contaCaixaId: contaBanco.id,
        contaDestinoSuprimentoId: null,
      });

      contaBanco.saldoAtualEstimado = Math.round((saldoBanco - (2840 + 1100 + 3450)) * 100) / 100;

      const { salMineralXml, dieselS10Xml } = buildDemoSandboxNfeXmls(propriedadeId);
      const parsedSal = parseNfeXml(salMineralXml, { perfilFazenda: input.perfilProdutivo });
      const parsedDiesel = parseNfeXml(dieselS10Xml, { perfilFazenda: input.perfilProdutivo });

      notasDemo.push(
        this.storeParsedNotaInternal({
          tenantId,
          propriedadeId,
          parsed: parsedSal,
          canalCaptura: 'inbound_email',
        }).nota,
        this.storeParsedNotaInternal({
          tenantId,
          propriedadeId,
          parsed: parsedDiesel,
          canalCaptura: 'sefaz_dfe',
        }).nota,
      );

      // Rebanho modelo inicial: 80 Vacas + 30 Bois Gordos declarados na ADAPEC,
      // e +14 Bezerros nascidos no pasto ainda aguardando atualização na Ficha ADAPEC!
      const hoje = new Date().toISOString().slice(0, 10);
      const movsIniciais: StoredMovimentacaoRebanho[] = [
        {
          id: randomUUID(),
          tenantId,
          propriedadeId,
          tipoEvento: 'compra',
          categoriaEra: 'vaca',
          direcaoMovimento: 1,
          quantidadeCabecas: 80,
          afetaSaldoFisico: true,
          afetaSaldoAdapec: true,
          dataEvento: hoje,
          observacoes: 'Plantel inicial matrizes (Sincronizado ADAPEC)',
        },
        {
          id: randomUUID(),
          tenantId,
          propriedadeId,
          tipoEvento: 'compra',
          categoriaEra: 'boi_gordo',
          direcaoMovimento: 1,
          quantidadeCabecas: 30,
          afetaSaldoFisico: true,
          afetaSaldoAdapec: true,
          dataEvento: hoje,
          observacoes: 'Lote terminação pasto (Sincronizado ADAPEC)',
        },
        {
          id: randomUUID(),
          tenantId,
          propriedadeId,
          tipoEvento: 'nascimento',
          categoriaEra: 'bezerro',
          direcaoMovimento: 1,
          quantidadeCabecas: 14,
          afetaSaldoFisico: true,
          afetaSaldoAdapec: false,
          dataEvento: hoje,
          observacoes: 'Nascimentos safra da seca (Pendente declarar na ADAPEC)',
        },
      ];
      for (const mv of movsIniciais) {
        this.movimentacoesRebanho.set(mv.id, mv);
      }

      const contratosDemo: StoredContratoBarter[] = [
        {
          id: randomUUID(),
          tenantId,
          propriedadeId,
          tipo: 'trava_arroba_boi',
          numeroContrato: 'TERMO-BOI-2026-01',
          parceiroNome: 'Frigorífico Boi Verde S/A',
          produtoAgro: 'Boi Gordo',
          unidadeFisica: '@',
          quantidadeComprometida: 450,
          precoFixadoUnitario: 315,
          valorTotalEstimado: 141_750,
          dataVencimentoEntrega: '2026-12-15',
          status: 'ativo',
          observacoes: 'Trava a termo de 25 bois de terminação (18@/cab)',
        },
        {
          id: randomUUID(),
          tenantId,
          propriedadeId,
          tipo: 'barter_insumo_soja',
          numeroContrato: 'BARTER-ADUBO-2026',
          parceiroNome: 'Cooperativa Agro Cerrado',
          produtoAgro: 'Soja Comercial',
          unidadeFisica: 'sc',
          quantidadeComprometida: 600,
          precoFixadoUnitario: 122,
          valorTotalEstimado: 73_200,
          dataVencimentoEntrega: '2027-03-30',
          status: 'ativo',
          observacoes: 'Troca de NPK + Sementes pela colheita da safra',
        },
      ];
      for (const cb of contratosDemo) {
        this.contratosBarter.set(cb.id, cb);
      }
    }

    const {
      participacaoTitularPct: _pct,
      tipoExploracao: _te,
      participantesExploracao: _pe,
      proximoNumeroNfpe: _nfp,
      cpfCnpjTitular: _doc,
      createdAtIso: _cat,
      ...publicProp
    } = prop;
    return {
      tenantId,
      propriedade: publicProp,
      contasCaixa: [contaBanco, contaSuprimento],
      centrosOperacionaisCriados: centrosCriados,
      notasDemonstracaoPendentes: notasDemo,
    };
  }

  async listarPropriedades(
    member: TenantMemberContext,
    _inboundDomain: string,
  ): Promise<PropriedadeSummaryDto[]> {
    const result: PropriedadeSummaryDto[] = [];
    for (const p of this.propriedades.values()) {
      if (p.tenantId !== member.tenantId) continue;
      if (
        member.propriedadesPermitidasIds !== null &&
        !member.propriedadesPermitidasIds.includes(p.id)
      ) {
        continue;
      }
      const {
        participacaoTitularPct: _pct,
        tipoExploracao: _te,
        participantesExploracao: _pe,
        proximoNumeroNfpe: _nfp,
        ...publicProp
      } = p;
      result.push(publicProp);
    }
    return result;
  }

  async atualizarConfiguracoesPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
    input: PropriedadeUpdateConfigInput,
    inboundDomain: string,
  ): Promise<PropriedadeSummaryDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);

    if (input.perfilProdutivo !== undefined) prop.perfilProdutivo = input.perfilProdutivo;
    if (input.modoInterface !== undefined) prop.modoInterface = input.modoInterface;
    if (input.estoqueAtivo !== undefined) prop.estoqueAtivo = input.estoqueAtivo;
    if (input.concluirConferenciaInicialEstoque) {
      prop.estoqueConferenciaInicialPendente = false;
    }
    if (input.allowSupportAccess !== undefined) {
      prop.allowSupportAccess = input.allowSupportAccess;
      this.tenantAllowSupportAccess.set(prop.tenantId, input.allowSupportAccess);
    }
    prop.emailInboundEndereco = `${prop.emailInboundSlug}@${inboundDomain}`;

    const {
      participacaoTitularPct: _pct,
      tipoExploracao: _te,
      participantesExploracao: _pe,
      proximoNumeroNfpe: _nfp,
      cpfCnpjTitular: _doc,
      createdAtIso: _cat,
      ...publicProp
    } = prop;
    return publicProp;
  }

  async listarCentrosOperacionais(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<CentroOperacionalDto[]> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);

    return [...this.centrosOperacionais.values()].filter(
      (c) => c.propriedadeId === propriedadeId,
    );
  }

  async listarLancamentosRecentes(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<LancamentoCreatedDto[]> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);

    return [...this.lancamentos.values()]
      .filter((l) => l.propriedadeId === propriedadeId)
      .reverse()
      .slice(0, 30)
      .map((l) => ({
        id: l.id,
        propriedadeId: l.propriedadeId,
        natureza: l.natureza,
        categoriaId: l.categoriaId,
        descricao: l.descricao,
        valorTotal: l.valorTotal,
        compoeLcdpr: l.compoeLcdpr,
        deduplicadoPorClientMutationId: false,
        parcelas: [...this.parcelas.values()]
          .filter((p) => p.lancamentoId === l.id)
          .map(({ tenantId: _t, ...pub }) => pub),
      }));
  }

  async limparDadosDemonstracao(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<LimparDemonstracaoResultDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) {
      throw forbiddenOrNotFoundError();
    }
    assertIsTenantOwner(member, prop.tenantId, prop.id);

    if (!prop.modeloDemonstracao) {
      throw new AppError(
        409,
        'NOT_DEMO_PROPERTY',
        'Operação bloqueada: esta propriedade já está em modo real de produção.',
      );
    }

    let notasRemovidas = 0;
    for (const [id, n] of this.notas.entries()) {
      if (n.propriedadeId === propriedadeId) {
        this.notas.delete(id);
        notasRemovidas++;
      }
    }

    let lancamentosRemovidos = 0;
    for (const [id, l] of this.lancamentos.entries()) {
      if (l.propriedadeId === propriedadeId) {
        this.lancamentos.delete(id);
        lancamentosRemovidos++;
      }
    }
    for (const [id, p] of this.parcelas.entries()) {
      if (p.propriedadeId === propriedadeId) {
        this.parcelas.delete(id);
      }
    }

    let insumosRemovidos = 0;
    for (const [id, ins] of this.insumos.entries()) {
      if (ins.propriedadeId === propriedadeId) {
        this.insumos.delete(id);
        insumosRemovidos++;
      }
    }

    let centrosRemovidos = 0;
    for (const [id, c] of this.centrosOperacionais.entries()) {
      if (c.propriedadeId === propriedadeId) {
        this.centrosOperacionais.delete(id);
        centrosRemovidos++;
      }
    }

    for (const [id, mv] of this.movimentacoesRebanho.entries()) {
      if (mv.propriedadeId === propriedadeId) {
        this.movimentacoesRebanho.delete(id);
      }
    }

    for (const [id, ext] of this.extratosBancarios.entries()) {
      if (ext.propriedadeId === propriedadeId) {
        this.extratosBancarios.delete(id);
      }
    }

    for (const [id, cb] of this.contratosBarter.entries()) {
      if (cb.propriedadeId === propriedadeId) {
        this.contratosBarter.delete(id);
      }
    }

    for (const conta of this.contasCaixa.values()) {
      if (conta.propriedadeId === propriedadeId) {
        conta.saldoInicial = 0;
        conta.saldoAtualEstimado = 0;
      }
    }

    prop.modeloDemonstracao = false;
    prop.estoqueConferenciaInicialPendente = true;

    return {
      propriedadeId,
      modeloDemonstracaoAtivo: false,
      notasRemovidas,
      lancamentosRemovidos,
      insumosRemovidos,
      centrosRemovidos,
    };
  }

  async ingerirEmailInbound(
    email: NormalizedInboundEmail,
  ): Promise<InboundEmailProcessResultDto> {
    if (this.inboundMessageIds.has(email.messageId)) {
      return {
        messageId: email.messageId,
        statusProcessamento: 'duplicado_message_id',
        propriedadeId: null,
        notasIngeridas: 0,
        notasDeduplicadas: 0,
      };
    }
    this.inboundMessageIds.add(email.messageId);

    const targetProp = [...this.propriedades.values()].find(
      (p) => p.emailInboundSlug === email.emailInboundSlug,
    );
    if (!targetProp) {
      return {
        messageId: email.messageId,
        statusProcessamento: 'destinatario_desconhecido',
        propriedadeId: null,
        notasIngeridas: 0,
        notasDeduplicadas: 0,
      };
    }

    const parsedXmls = email.fiscalAttachments
      .map((a) => a.parsedNfe)
      .filter((p): p is ParsedNfeDocument => Boolean(p));

    if (parsedXmls.length === 0) {
      return {
        messageId: email.messageId,
        statusProcessamento: 'sem_anexo_fiscal',
        propriedadeId: targetProp.id,
        notasIngeridas: 0,
        notasDeduplicadas: 0,
      };
    }

    let notasIngeridas = 0;
    let notasDeduplicadas = 0;

    for (const parsed of parsedXmls) {
      const res = this.storeParsedNotaInternal({
        tenantId: targetProp.tenantId,
        propriedadeId: targetProp.id,
        parsed,
        canalCaptura: 'inbound_email',
      });
      if (res.deduplicada) notasDeduplicadas++;
      else notasIngeridas++;
    }

    return {
      messageId: email.messageId,
      statusProcessamento: 'processado',
      propriedadeId: targetProp.id,
      notasIngeridas,
      notasDeduplicadas,
    };
  }

  async ingerirXmlManualAutenticado(
    member: TenantMemberContext,
    propriedadeId: string,
    parsed: ParsedNfeDocument,
    canalCaptura: CanalCapturaFiscal = 'upload_manual',
  ): Promise<IngerirNotaResultDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);

    return this.storeParsedNotaInternal({
      tenantId: prop.tenantId,
      propriedadeId: prop.id,
      parsed,
      canalCaptura,
    });
  }

  async listarNotasPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
    statusTriagem?: StatusTriagemDocumento,
  ): Promise<NotaCard1ToqueDto[]> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);

    const out: NotaCard1ToqueDto[] = [];
    for (const n of this.notas.values()) {
      if (n.propriedadeId !== propriedadeId) continue;
      if (statusTriagem && n.statusTriagem !== statusTriagem) continue;
      const { duplicatas: _d, itens: _i, naturezaSugerida: _ns, ...publicCard } = n;
      out.push(publicCard);
    }
    return out;
  }

  async confirmarNota1Toque(
    member: TenantMemberContext,
    documentoFiscalId: string,
    input: NotaConfirmar1ToqueInput,
  ): Promise<ConfirmarNota1ToqueResultDto> {
    const nota = this.notas.get(documentoFiscalId);
    if (!nota) throw forbiddenOrNotFoundError();

    // BOLA / IDOR Primário + RBAC
    assertCanWriteProperty(member, nota.tenantId, nota.propriedadeId);

    // BOLA / IDOR Secundário (centroOperacionalId e contaCaixaId)
    this.assertSecondaryReferencesBelongToTenant(member, nota.propriedadeId, {
      centroOperacionalId: input.centroOperacionalId,
      contaCaixaId: input.contaCaixaId,
    });

    if (nota.statusTriagem === 'processada') {
      const existingLanc = [...this.lancamentos.values()].find(
        (l) => l.documentoFiscalId === nota.id,
      );
      return {
        jaProcessada: true,
        documentoFiscalId: nota.id,
        lancamentoId: existingLanc?.id ?? '',
        parcelasCriadas: 0,
        itensEstoqueSombra: 0,
      };
    }

    const categoriaFinal = input.categoriaId ?? nota.categoriaPrincipalSugeridaId;
    if (nota.emitenteDocumento) {
      this.parceiroCategoriaPadrao.set(
        `${nota.tenantId}:${nota.emitenteDocumento}`,
        categoriaFinal,
      );
    }

    const lancamentoId = randomUUID();
    const dataComp = (nota.dataEmissao ?? new Date().toISOString()).slice(0, 10);
    this.lancamentos.set(lancamentoId, {
      id: lancamentoId,
      tenantId: nota.tenantId,
      propriedadeId: nota.propriedadeId,
      natureza: nota.naturezaSugerida ?? 'despesa',
      categoriaId: categoriaFinal,
      parceiroId: null,
      centroOperacionalId: input.centroOperacionalId ?? null,
      documentoFiscalId: nota.id,
      descricao: nota.resumoAmigavel.tituloCurto,
      dataCompetencia: dataComp,
      valorTotal: nota.valorTotal,
      compoeLcdpr: true,
      clientMutationId: input.clientMutationId ?? null,
    });

    const dups =
      nota.duplicatas.length > 0
        ? nota.duplicatas
        : [{ numeroParcela: 1, dataVencimento: dataComp, valorParcela: nota.valorTotal }];

    dups.forEach((dup, idx) => {
      const paga = idx === 0 && Boolean(input.marcarPrimeiraParcelaPaga);
      const pid = randomUUID();
      this.parcelas.set(pid, {
        id: pid,
        tenantId: nota.tenantId,
        propriedadeId: nota.propriedadeId,
        lancamentoId,
        numeroParcela: idx + 1,
        totalParcelas: dups.length,
        dataVencimento: dup.dataVencimento,
        dataPagamento: paga ? (input.dataPagamentoPrimeiraParcela ?? dataComp) : null,
        valorParcela: dup.valorParcela,
        jurosMulta: 0,
        desconto: 0,
        valorRetencaoImposto: 0,
        valorPago: paga ? dup.valorParcela : null,
        status: paga ? 'pago' : 'pendente',
        contaCaixaId: input.contaCaixaId ?? null,
        contaDestinoSuprimentoId: null,
      });
    });

    // Estoque "Sombra" Automático (alimentado mesmo no Modo Essencial!)
    let itensEstoqueSombra = 0;
    for (const item of nota.itens) {
      if (!item.geraEntradaEstoque) continue;
      const existingIns = [...this.insumos.values()].find(
        (ins) =>
          ins.propriedadeId === nota.propriedadeId &&
          ins.nome.toUpperCase() === item.descricaoOriginal.toUpperCase(),
      );

      if (!existingIns) {
        const insId = randomUUID();
        this.insumos.set(insId, {
          id: insId,
          tenantId: nota.tenantId,
          propriedadeId: nota.propriedadeId,
          categoriaId: item.categoriaSugeridaId,
          nome: item.descricaoOriginal,
          codigoNcmPadrao: item.ncm,
          unidadeControle: item.unidadeComercial,
          saldoAtual: item.quantidadeComercial,
          estoqueMinimo: resolveEstoqueMinimoEfetivo(item.unidadeComercial, null),
          custoMedioUnitario: item.valorUnitario,
        });
      } else {
        const baseSaldo = Math.max(existingIns.saldoAtual, 0);
        const novoSaldo = baseSaldo + item.quantidadeComercial;
        existingIns.custoMedioUnitario =
          novoSaldo > 0
            ? Math.round(
                ((baseSaldo * existingIns.custoMedioUnitario +
                  item.quantidadeComercial * item.valorUnitario) /
                  novoSaldo) *
                  10000,
              ) / 10000
            : item.valorUnitario;
        existingIns.saldoAtual += item.quantidadeComercial;
      }
      itensEstoqueSombra++;
    }

    nota.statusTriagem = 'processada';
    if (input.clientMutationId) {
      this.offlineMutationsLog.set(input.clientMutationId, {
        tenantId: nota.tenantId,
        entidadeId: lancamentoId,
      });
    }

    return {
      jaProcessada: false,
      documentoFiscalId: nota.id,
      lancamentoId,
      parcelasCriadas: dups.length,
      itensEstoqueSombra,
    };
  }

  async listarEstoquePropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<{
    propriedadeId: string;
    estoqueConferenciaInicialPendente: boolean;
    itens: InsumoEstoqueDto[];
  }> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);

    const itens: InsumoEstoqueDto[] = [];
    for (const ins of this.insumos.values()) {
      if (ins.propriedadeId === propriedadeId) {
        const { tenantId: _t, ...pub } = ins;
        itens.push(pub);
      }
    }

    return {
      propriedadeId,
      estoqueConferenciaInicialPendente: prop.estoqueConferenciaInicialPendente,
      itens,
    };
  }

  async criarLancamentoFinanceiro(
    member: TenantMemberContext,
    input: LancamentoFinanceiroCreateInput,
  ): Promise<LancamentoCreatedDto> {
    const prop = this.propriedades.get(input.propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);
    this.assertTenantSubscriptionWriteAccess(prop.tenantId);

    this.assertSecondaryReferencesBelongToTenant(member, prop.id, {
      centroOperacionalId: input.centroOperacionalId,
    });
    for (const p of input.parcelas) {
      this.assertSecondaryReferencesBelongToTenant(member, prop.id, {
        contaCaixaId: p.contaCaixaId,
        contaDestinoSuprimentoId: p.contaDestinoSuprimentoId,
      });
    }

    // Idempotência por clientMutationId
    if (input.clientMutationId) {
      const existing = [...this.lancamentos.values()].find(
        (l) => l.clientMutationId === input.clientMutationId,
      );
      if (existing) {
        if (existing.tenantId !== member.tenantId) {
          throw forbiddenOrNotFoundError();
        }
        const parcelasExist = [...this.parcelas.values()]
          .filter((p) => p.lancamentoId === existing.id)
          .map(({ tenantId: _t, ...pub }) => pub);
        return {
          id: existing.id,
          propriedadeId: existing.propriedadeId,
          natureza: existing.natureza,
          categoriaId: existing.categoriaId,
          descricao: existing.descricao,
          valorTotal: existing.valorTotal,
          compoeLcdpr: existing.compoeLcdpr,
          deduplicadoPorClientMutationId: true,
          parcelas: parcelasExist,
        };
      }
    }

    const catPadrao = CATEGORIAS_PADRAO_OLHO.find((c) => c.id === input.categoriaId);
    const isTransferenciaOuNaoDedutivel =
      input.natureza === 'transferencia_interna' ||
      input.categoriaId === CATEGORIA_IDS.SUPRIMENTO_CAIXA_GERENTE ||
      input.categoriaId === CATEGORIA_IDS.RETIRADA_PESSOAL_DONO ||
      input.categoriaId === CATEGORIA_IDS.AMORTIZACAO_FINANCIAMENTO;

    const compoeLcdpr = isTransferenciaOuNaoDedutivel
      ? false
      : (input.compoeLcdpr ?? catPadrao?.compoeLcdpr ?? true);

    const id = randomUUID();
    this.lancamentos.set(id, {
      id,
      tenantId: prop.tenantId,
      propriedadeId: prop.id,
      natureza: input.natureza,
      categoriaId: input.categoriaId,
      parceiroId: input.parceiroId ?? null,
      centroOperacionalId: input.centroOperacionalId ?? null,
      documentoFiscalId: input.documentoFiscalId ?? null,
      descricao: input.descricao,
      dataCompetencia: input.dataCompetencia,
      valorTotal: input.valorTotal,
      compoeLcdpr,
      clientMutationId: input.clientMutationId ?? null,
    });

    const parcelasOut: ParcelaDto[] = input.parcelas.map((p, idx) => {
      const pid = randomUUID();
      const liquido =
        p.status === 'pago'
          ? (p.valorPago ??
            calcularLiquidoParcela({
              valorParcela: p.valorParcela,
              jurosMulta: p.jurosMulta,
              desconto: p.desconto,
              valorRetencaoImposto: p.valorRetencaoImposto,
            }))
          : null;

      const storedP: StoredParcela = {
        id: pid,
        tenantId: prop.tenantId,
        propriedadeId: prop.id,
        lancamentoId: id,
        numeroParcela: p.numeroParcela ?? idx + 1,
        totalParcelas: input.parcelas.length,
        dataVencimento: p.dataVencimento,
        dataPagamento: p.status === 'pago' ? (p.dataPagamento ?? input.dataCompetencia) : null,
        valorParcela: p.valorParcela,
        jurosMulta: p.jurosMulta,
        desconto: p.desconto,
        valorRetencaoImposto: p.valorRetencaoImposto,
        valorPago: liquido,
        status: p.status,
        contaCaixaId: p.contaCaixaId ?? null,
        contaDestinoSuprimentoId: p.contaDestinoSuprimentoId ?? null,
      };
      this.parcelas.set(pid, storedP);
      const { tenantId: _t, ...pub } = storedP;
      return pub;
    });

    if (input.clientMutationId) {
      this.offlineMutationsLog.set(input.clientMutationId, {
        tenantId: prop.tenantId,
        entidadeId: id,
      });
    }

    return {
      id,
      propriedadeId: prop.id,
      natureza: input.natureza,
      categoriaId: input.categoriaId,
      descricao: input.descricao,
      valorTotal: input.valorTotal,
      compoeLcdpr,
      deduplicadoPorClientMutationId: false,
      parcelas: parcelasOut,
    };
  }

  async baixarParcelaFinanceira(
    member: TenantMemberContext,
    parcelaId: string,
    input: ParcelaBaixarInput,
  ): Promise<ParcelaDto> {
    const parcela = this.parcelas.get(parcelaId);
    if (!parcela) throw forbiddenOrNotFoundError();

    assertCanWriteProperty(member, parcela.tenantId, parcela.propriedadeId);
    this.assertTenantSubscriptionWriteAccess(parcela.tenantId);
    this.assertSecondaryReferencesBelongToTenant(member, parcela.propriedadeId, {
      contaCaixaId: input.contaCaixaId,
    });

    parcela.dataPagamento = input.dataPagamento;
    parcela.contaCaixaId = input.contaCaixaId;
    parcela.jurosMulta = input.jurosMulta;
    parcela.desconto = input.desconto;
    parcela.valorRetencaoImposto = input.valorRetencaoImposto;
    parcela.valorPago = calcularLiquidoParcela({
      valorParcela: parcela.valorParcela,
      jurosMulta: input.jurosMulta,
      desconto: input.desconto,
      valorRetencaoImposto: input.valorRetencaoImposto,
    });
    parcela.status = 'pago';

    if (input.clientMutationId) {
      this.offlineMutationsLog.set(input.clientMutationId, {
        tenantId: parcela.tenantId,
        entidadeId: parcela.id,
      });
    }

    const { tenantId: _t, ...pub } = parcela;
    return pub;
  }

  async obterResumoCaixaPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<ResumoCaixaPropriedadeDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);

    let receitaBruta = 0;
    let impostosRetidosFonte = 0;
    let entradasLiquidasCaixa = 0;
    let saidasAtividadeRural = 0;
    let saidasNaoDedutiveisPessoais = 0;

    for (const p of this.parcelas.values()) {
      if (p.propriedadeId !== propriedadeId || p.status !== 'pago') continue;
      const lanc = this.lancamentos.get(p.lancamentoId);
      if (!lanc) continue;
      const pago = p.valorPago ?? p.valorParcela;

      if (lanc.natureza === 'receita') {
        receitaBruta += p.valorParcela;
        impostosRetidosFonte += p.valorRetencaoImposto;
        entradasLiquidasCaixa += pago;
      } else if (lanc.natureza === 'despesa') {
        if (lanc.compoeLcdpr) saidasAtividadeRural += pago;
        else saidasNaoDedutiveisPessoais += pago;
      }
    }

    const contas: ContaCaixaDto[] = [];
    for (const c of this.contasCaixa.values()) {
      if (
        c.tenantId === prop.tenantId &&
        (c.propriedadeId === null || c.propriedadeId === propriedadeId)
      ) {
        contas.push({
          ...c,
          saldoAtualEstimado: this.computeSaldoConta(c),
        });
      }
    }

    return {
      propriedadeId,
      receitaBruta: Math.round(receitaBruta * 100) / 100,
      impostosRetidosFonte: Math.round(impostosRetidosFonte * 100) / 100,
      entradasLiquidasCaixa: Math.round(entradasLiquidasCaixa * 100) / 100,
      saidasAtividadeRural: Math.round(saidasAtividadeRural * 100) / 100,
      saidasNaoDedutiveisPessoais: Math.round(saidasNaoDedutiveisPessoais * 100) / 100,
      resultadoLiquidoFazenda:
        Math.round((entradasLiquidasCaixa - saidasAtividadeRural) * 100) / 100,
      contas,
    };
  }

  async processarBatchMutacoesOffline(
    member: TenantMemberContext,
    mutations: OfflineMutationEnvelope[],
  ): Promise<{ processedCount: number; results: SyncMutationItemResult[] }> {
    const results: SyncMutationItemResult[] = [];

    for (const env of mutations) {
      try {
        // Verifica primeiro se já foi processado com sucesso no mesmo tenant
        const prev = this.offlineMutationsLog.get(env.clientMutationId);
        if (prev) {
          if (prev.tenantId !== member.tenantId) {
            throw forbiddenOrNotFoundError();
          }
          results.push({
            clientMutationId: env.clientMutationId,
            status: 'duplicate_ignored',
            entidadeId: prev.entidadeId,
          });
          continue;
        }

        // BOLA/IDOR na propriedade alvo do envelope
        const prop = this.propriedades.get(env.propriedadeId);
        if (!prop) {
          throw forbiddenOrNotFoundError();
        }
        assertCanWriteProperty(member, prop.tenantId, prop.id);

        if (env.operacao === 'lancamento.criar') {
          const parsed = LancamentoFinanceiroCreateSchema.parse({
            ...env.payload,
            propriedadeId: env.propriedadeId,
            clientMutationId: env.clientMutationId,
          });
          const created = await this.criarLancamentoFinanceiro(member, parsed);
          results.push({
            clientMutationId: env.clientMutationId,
            status: created.deduplicadoPorClientMutationId ? 'duplicate_ignored' : 'applied',
            entidadeId: created.id,
          });
        } else if (env.operacao === 'parcela.baixar') {
          const parcelaId = String(env.payload.parcelaId ?? '');
          const parsed = ParcelaBaixarSchema.parse({
            ...env.payload,
            clientMutationId: env.clientMutationId,
          });
          const updated = await this.baixarParcelaFinanceira(member, parcelaId, parsed);
          results.push({
            clientMutationId: env.clientMutationId,
            status: 'applied',
            entidadeId: updated.id,
          });
        } else if (env.operacao === 'nota.confirmar_1_toque') {
          const docId = String(env.payload.documentoFiscalId ?? '');
          const parsed = NotaConfirmar1ToqueSchema.parse({
            ...env.payload,
            clientMutationId: env.clientMutationId,
          });
          const confirmed = await this.confirmarNota1Toque(member, docId, parsed);
          results.push({
            clientMutationId: env.clientMutationId,
            status: confirmed.jaProcessada ? 'duplicate_ignored' : 'applied',
            entidadeId: confirmed.lancamentoId,
          });
        } else if (env.operacao === 'rebanho.movimentar') {
          const parsed = MovimentacaoRebanhoCreateSchema.parse({
            ...env.payload,
            propriedadeId: env.propriedadeId,
            clientMutationId: env.clientMutationId,
          });
          const mov = await this.registrarMovimentacaoRebanho(member, parsed);
          results.push({
            clientMutationId: env.clientMutationId,
            status: 'applied',
            entidadeId: mov.id,
          });
        } else if (env.operacao === 'estoque.consumir_campo') {
          const parsed = ConsumoEstoqueCampoSchema.parse({
            ...env.payload,
            clientMutationId: env.clientMutationId,
          });
          const consumed = await this.consumirInsumoEstoqueCampo(
            member,
            env.propriedadeId,
            parsed,
          );
          results.push({
            clientMutationId: env.clientMutationId,
            status: consumed.deduplicadoPorClientMutationId ? 'duplicate_ignored' : 'applied',
            entidadeId: consumed.movimentacaoId,
          });
        } else if (env.operacao === 'captura.multimodal') {
          const parsed = CapturaMultimodalSchema.parse({
            ...env.payload,
            clientMutationId: env.clientMutationId,
          });
          const cap = await this.capturarCardMultimodal(member, env.propriedadeId, parsed);
          results.push({
            clientMutationId: env.clientMutationId,
            status: 'applied',
            entidadeId: cap.nota.id,
          });
        } else {
          results.push({
            clientMutationId: env.clientMutationId,
            status: 'error',
            errorCode: 'UNSUPPORTED_OFFLINE_OP',
            errorMessage: `Operação ${env.operacao} será habilitada no módulo operacional avançado.`,
          });
        }
      } catch (err) {
        const code = err instanceof AppError ? err.code : 'VALIDATION_ERROR';
        const message =
          err instanceof AppError ? err.message : 'Payload inválido na fila offline.';
        results.push({
          clientMutationId: env.clientMutationId,
          status: 'error',
          errorCode: code,
          errorMessage: message,
        });
      }
    }

    return {
      processedCount: results.filter((r) => r.status === 'applied').length,
      results,
    };
  }

  async obterEspelhoRebanho(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<EspelhoRebanhoPropriedadeDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);

    const movs = [...this.movimentacoesRebanho.values()].filter(
      (m) => m.propriedadeId === propriedadeId && m.tenantId === prop.tenantId,
    );
    const agregado = agregarEspelhoPorEra(movs);

    return {
      propriedadeId,
      ...agregado,
      ultimosEventos: movs
        .slice(-15)
        .reverse()
        .map(({ tenantId: _t, ...pub }) => pub),
    };
  }

  async registrarMovimentacaoRebanho(
    member: TenantMemberContext,
    input: MovimentacaoRebanhoCreateInput,
  ): Promise<MovimentacaoRebanhoDto> {
    const prop = this.propriedades.get(input.propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);
    this.assertSecondaryReferencesBelongToTenant(member, input.propriedadeId, {
      centroOperacionalId: input.centroOperacionalId,
    });

    if (input.clientMutationId) {
      const prev = this.offlineMutationsLog.get(input.clientMutationId);
      if (prev && prev.tenantId === member.tenantId && prev.entidadeId) {
        const existing = this.movimentacoesRebanho.get(prev.entidadeId);
        if (existing) {
          const { tenantId: _t, ...pub } = existing;
          return pub;
        }
      }
    }

    const stored: StoredMovimentacaoRebanho = {
      id: randomUUID(),
      tenantId: prop.tenantId,
      propriedadeId: prop.id,
      tipoEvento: input.tipoEvento,
      categoriaEra: input.categoriaEra,
      direcaoMovimento: input.direcaoMovimento,
      quantidadeCabecas: input.quantidadeCabecas,
      afetaSaldoFisico: input.afetaSaldoFisico,
      afetaSaldoAdapec: input.afetaSaldoAdapec,
      dataEvento: input.dataEvento,
      observacoes: input.observacoes ?? null,
    };
    this.movimentacoesRebanho.set(stored.id, stored);

    if (input.clientMutationId) {
      this.offlineMutationsLog.set(input.clientMutationId, {
        tenantId: prop.tenantId,
        entidadeId: stored.id,
      });
    }

    const { tenantId: _t, ...pub } = stored;
    return pub;
  }

  async sincronizarFichaAdapec(
    member: TenantMemberContext,
    propriedadeId: string,
    input: SincronizarAdapecInput,
  ): Promise<EspelhoRebanhoPropriedadeDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);

    const espelhoAtual = await this.obterEspelhoRebanho(member, propriedadeId);
    const dataDecl = input.dataDeclaracao ?? new Date().toISOString().slice(0, 10);

    for (const item of espelhoAtual.categorias) {
      if (input.categoriaEra && item.categoriaEra !== input.categoriaEra) continue;
      if (item.divergenciaCabecas === 0) continue;

      const direcaoMovimento: 1 | -1 = item.divergenciaCabecas > 0 ? 1 : -1;
      const quantidadeCabecas = Math.abs(item.divergenciaCabecas);
      const mov: StoredMovimentacaoRebanho = {
        id: randomUUID(),
        tenantId: prop.tenantId,
        propriedadeId: prop.id,
        tipoEvento: 'declaracao_adapec',
        categoriaEra: item.categoriaEra,
        direcaoMovimento,
        quantidadeCabecas,
        afetaSaldoFisico: false,
        afetaSaldoAdapec: true,
        dataEvento: dataDecl,
        observacoes: input.numeroProtocoloAdapec
          ? `Declaração Ficha ADAPEC (${input.numeroProtocoloAdapec})`
          : 'Atualização de Ficha Fiscal ADAPEC/SEFAZ',
      };
      this.movimentacoesRebanho.set(mov.id, mov);
    }

    return this.obterEspelhoRebanho(member, propriedadeId);
  }

  async emitirNfpeRapida(
    member: TenantMemberContext,
    propriedadeId: string,
    input: EmitirNfpeRapidaInput,
  ): Promise<EmitirNfpeRapidaResultDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);
    this.assertSecondaryReferencesBelongToTenant(member, propriedadeId, {
      centroOperacionalId: input.centroOperacionalId,
      contaCaixaId: input.contaCaixaId,
    });

    const dataEmissao = input.dataEmissao ?? new Date().toISOString().slice(0, 10);
    const draft = prepararReceitaProntaNfpe({
      tipoOperacao: input.tipoOperacao,
      ufOrigem: prop.uf,
      ufDestino: input.destinatarioUf,
      quantidade: input.quantidade,
      valorUnitario: input.valorUnitario,
      aliquotaFunruralPct: input.aliquotaFunruralPct,
      descontarFunruralNaNota: input.descontarFunruralNaNota,
      categoriaEraRebanho: input.categoriaEraRebanho,
      descricaoItemCustom: input.descricaoItemCustom,
    });

    const numeroNota = prop.proximoNumeroNfpe++;
    const serie = 1;
    const documentoFiscalId = randomUUID();
    const chaveAcesso = gerarChaveNfpe44Digitos({
      uf: prop.uf,
      dataEmissao,
      numeroNota,
      serie,
      seedId: documentoFiscalId,
    });
    const protocoloAutorizacao = `11726${String(numeroNota).padStart(10, '0')}`;

    let contaBancoPadraoId = input.contaCaixaId ?? null;
    if (!contaBancoPadraoId) {
      for (const ct of this.contasCaixa.values()) {
        if (
          ct.tenantId === prop.tenantId &&
          (ct.propriedadeId === null || ct.propriedadeId === propriedadeId) &&
          ct.tipo === 'banco'
        ) {
          contaBancoPadraoId = ct.id;
          break;
        }
      }
    }

    let lancamentoFinanceiroId: string | null = null;
    if (draft.geraReceitaFinanceira) {
      const lanc = await this.criarLancamentoFinanceiro(member, {
        propriedadeId,
        natureza: 'receita',
        origem: 'nfpe_emitida',
        categoriaId: draft.categoriaFinanceiraId,
        centroOperacionalId: input.centroOperacionalId ?? null,
        documentoFiscalId,
        descricao: `NFP-e #${numeroNota} — ${draft.descricaoItem} (${input.destinatarioNome})`,
        dataCompetencia: dataEmissao,
        quantidade: input.quantidade,
        unidade: draft.unidadeComercial.toLowerCase(),
        valorUnitario: input.valorUnitario,
        valorTotal: draft.valorBruto,
        compoeLcdpr: draft.compoeLcdpr,
        parcelas: [
          {
            numeroParcela: 1,
            totalParcelas: 1,
            dataVencimento: dataEmissao,
            dataPagamento: input.jaRecebidoNoBanco ? dataEmissao : null,
            valorParcela: draft.valorBruto,
            jurosMulta: 0,
            desconto: 0,
            valorRetencaoImposto: draft.valorFunruralRetido,
            detalheRetencaoImposto:
              draft.valorFunruralRetido > 0 ? { funrural: draft.valorFunruralRetido } : {},
            valorPago: input.jaRecebidoNoBanco ? draft.valorLiquidoReceber : null,
            status: input.jaRecebidoNoBanco ? 'pago' : 'pendente',
            formaPagamento: 'transferencia',
            contaCaixaId: contaBancoPadraoId,
          },
        ],
      });
      lancamentoFinanceiroId = lanc.id;
    }

    if (draft.baixaRebanhoCabecas > 0) {
      const movVenda: StoredMovimentacaoRebanho = {
        id: randomUUID(),
        tenantId: prop.tenantId,
        propriedadeId,
        tipoEvento: 'venda',
        categoriaEra: input.categoriaEraRebanho,
        direcaoMovimento: -1,
        quantidadeCabecas: draft.baixaRebanhoCabecas,
        afetaSaldoFisico: true,
        afetaSaldoAdapec: true,
        dataEvento: dataEmissao,
        observacoes: `Baixa automática por NFP-e #${numeroNota} (${input.destinatarioNome})`,
      };
      this.movimentacoesRebanho.set(movVenda.id, movVenda);
    }

    return {
      documentoFiscalId,
      numeroNota,
      serie,
      chaveAcesso,
      protocoloAutorizacao,
      statusSefaz: 'autorizada',
      naturezaOperacao: draft.naturezaOperacao,
      cfop: draft.cfop,
      destinatarioNome: input.destinatarioNome,
      valorBruto: draft.valorBruto,
      valorFunruralRetido: draft.valorFunruralRetido,
      valorLiquido: draft.valorLiquidoReceber,
      lancamentoFinanceiroId,
      cabecasBaixadasRebanho: draft.baixaRebanhoCabecas,
    };
  }

  async exportarLcdprTxt(
    member: TenantMemberContext,
    propriedadeId: string,
    query: ExportarLcdprQueryInput,
  ): Promise<ArquivoLcdprResult> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);

    const contasDoImovel = [...this.contasCaixa.values()].filter(
      (c) =>
        c.tenantId === prop.tenantId &&
        (c.propriedadeId === null || c.propriedadeId === propriedadeId) &&
        c.tipo === 'banco',
    );

    const mapaCodigoConta = new Map<string, string>();
    const contasBancarias = contasDoImovel.map((c, idx) => {
      const cod = String(idx + 1).padStart(3, '0');
      mapaCodigoConta.set(c.id, cod);
      return {
        codigoConta: cod,
        codigoBancoFebraban: '001',
        agencia: '0001',
        contaNumero: String(10000 + idx),
        nome: c.nome,
      };
    });

    const movimentosCaixa = [...this.parcelas.values()]
      .filter((p) => p.propriedadeId === propriedadeId && p.tenantId === prop.tenantId)
      .flatMap((p) => {
        const lanc = this.lancamentos.get(p.lancamentoId);
        if (!lanc) return [];
        const dataEfetiva = p.dataPagamento ?? p.dataVencimento;
        const codConta = (p.contaCaixaId && mapaCodigoConta.get(p.contaCaixaId)) ?? '001';
        return [
          {
            dataPagamento: dataEfetiva,
            codigoImovel: '001',
            codigoConta: codConta,
            numeroDocumento: p.id.slice(0, 8).toUpperCase(),
            tipoDocumento: (lanc.documentoFiscalId ? '1' : '3') as '1' | '3',
            historico: lanc.descricao,
            cpfCnpjParticipante: query.cpfCnpjTitular ?? '12345678909',
            natureza: lanc.natureza,
            valorEfetivoReais: p.valorPago ?? p.valorParcela,
            compoeLcdpr: lanc.compoeLcdpr,
            statusParcela: p.status,
          },
        ];
      });

    return gerarArquivoLcdprTxt({
      anoBase: query.ano,
      cpfCnpjTitular: query.cpfCnpjTitular ?? '12345678909',
      nomeTitular: query.nomeTitular ?? `TITULAR ${prop.nome.toUpperCase()}`,
      imovel: {
        codigoImovel: '001',
        nome: prop.nome,
        uf: prop.uf,
        municipio: prop.municipio ?? 'ZONA RURAL',
        cibNirf: '00000001',
        inscricaoEstadual: 'ISENTO',
        tipoExploracao: prop.tipoExploracao,
        participacaoTitularPct: prop.participacaoTitularPct,
        participantesExploracao: prop.participantesExploracao,
      },
      contasBancarias,
      movimentosCaixa,
    });
  }

  async vincularTelefoneWhatsapp(
    principal: AuthPrincipal,
    telefoneWhatsapp: string,
  ): Promise<{ usuarioId: string; telefoneWhatsapp: string }> {
    const cleanDigits = telefoneWhatsapp.replace(/\D/g, '');
    this.whatsappToUserId.set(cleanDigits, principal.usuarioId);
    if (cleanDigits.startsWith('55') && cleanDigits.length >= 12) {
      this.whatsappToUserId.set(cleanDigits.slice(2), principal.usuarioId);
    } else if (!cleanDigits.startsWith('55') && cleanDigits.length >= 10) {
      this.whatsappToUserId.set(`55${cleanDigits}`, principal.usuarioId);
    }
    return {
      usuarioId: principal.usuarioId,
      telefoneWhatsapp: cleanDigits,
    };
  }

  private async storeMultimodalCardInternal(params: {
    prop: StoredPropriedade;
    input: CapturaMultimodalInput;
    canalCaptura: CanalCapturaFiscal;
  }): Promise<CapturaMultimodalResultDto> {
    if (params.input.clientMutationId) {
      const prev = this.offlineMutationsLog.get(params.input.clientMutationId);
      if (prev && prev.tenantId === params.prop.tenantId && prev.entidadeId) {
        const existingNota = this.notas.get(prev.entidadeId);
        if (existingNota) {
          const { duplicatas: _d, itens: _i, naturezaSugerida: _ns, ...pub } = existingNota;
          const extractor = createFieldMultimodalExtractor();
          const extracao = await extractor.extractFromFieldInput({
            modalidade: params.input.modalidade,
            textoTranscritoOuOcr: params.input.textoTranscritoOuOcr,
            perfilFazenda: params.prop.perfilProdutivo,
          });
          return { nota: pub, extracao };
        }
      }
    }

    const centrosDisponiveis = [...this.centrosOperacionais.values()]
      .filter((c) => c.propriedadeId === params.prop.id)
      .map((c) => ({ id: c.id, nome: c.nome, tipo: c.tipo }));

    const extractor = createFieldMultimodalExtractor();
    const extracao = await extractor.extractFromFieldInput({
      modalidade: params.input.modalidade,
      textoTranscritoOuOcr: params.input.textoTranscritoOuOcr,
      imagemBase64: params.input.imagemBase64,
      mimeType: params.input.mimeType,
      perfilFazenda: params.prop.perfilProdutivo,
      centrosDisponiveis,
    });

    const dataRef = params.input.dataReferencia ?? new Date().toISOString().slice(0, 10);
    const id = randomUUID();
    const stored: StoredNota = {
      id,
      tenantId: params.prop.tenantId,
      propriedadeId: params.prop.id,
      chaveAcesso: null,
      numeroNota: null,
      serie: null,
      dataEmissao: dataRef,
      emitenteNome: extracao.fornecedorOuParceiro,
      emitenteDocumento: null,
      valorTotal: extracao.valorTotal,
      statusTriagem: 'aguardando_confirmacao',
      canalCaptura: params.canalCaptura,
      categoriaPrincipalSugeridaId: extracao.categoriaId,
      naturezaSugerida: extracao.natureza === 'receita' ? 'receita' : 'despesa',
      resumoAmigavel: {
        tituloCurto: extracao.tituloCurto,
        textoExplicativo: extracao.textoExplicativo,
        categoriaPrincipalNome: extracao.categoriaNome,
        quantidadeParcelas: 1,
        primeiroVencimento: dataRef,
      },
      duplicatas: [
        {
          numeroParcela: 1,
          dataVencimento: dataRef,
          valorParcela: extracao.valorTotal,
        },
      ],
      itens: [
        {
          numeroItem: 1,
          codigoProdutoFornecedor: null,
          eanGtin: null,
          descricaoOriginal: extracao.itemNomeEstoque,
          ncm: null,
          cfop: null,
          unidadeComercial: extracao.unidade.toUpperCase(),
          quantidadeComercial: extracao.quantidade,
          valorUnitario: extracao.valorUnitario,
          valorTotal: extracao.valorTotal,
          categoriaSugeridaId: extracao.categoriaId,
          confiancaClassificacao: extracao.confianca,
          geraEntradaEstoque: extracao.geraEntradaEstoque,
        },
      ],
    };

    this.notas.set(id, stored);
    if (params.input.clientMutationId) {
      this.offlineMutationsLog.set(params.input.clientMutationId, {
        tenantId: params.prop.tenantId,
        entidadeId: id,
      });
    }

    const { duplicatas: _d, itens: _i, naturezaSugerida: _ns, ...publicCard } = stored;
    return { nota: publicCard, extracao };
  }

  async capturarCardMultimodal(
    member: TenantMemberContext,
    propriedadeId: string,
    input: CapturaMultimodalInput,
  ): Promise<CapturaMultimodalResultDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);

    const canalCaptura: CanalCapturaFiscal =
      input.modalidade === 'whatsapp_texto' ? 'whatsapp' : 'upload_manual';

    return this.storeMultimodalCardInternal({
      prop,
      input,
      canalCaptura,
    });
  }

  async processarWebhookWhatsappBot(
    input: WhatsappWebhookPayloadInput,
  ): Promise<WhatsappWebhookProcessResultDto> {
    if (this.whatsappMessageIds.has(input.messageId)) {
      return {
        messageId: input.messageId,
        statusProcessamento: 'duplicado_message_id',
        propriedadeId: null,
        nota: null,
      };
    }

    const cleanDigits = input.telefoneRemetente.replace(/\D/g, '');
    const usuarioId = this.whatsappToUserId.get(cleanDigits);
    if (!usuarioId) {
      return {
        messageId: input.messageId,
        statusProcessamento: 'remetente_nao_vinculado',
        propriedadeId: null,
        nota: null,
      };
    }

    const memberships = this.membershipsByUser.get(usuarioId) ?? [];
    const writableMember = memberships.find((m) => m.papel !== 'contador');
    if (!writableMember) {
      return {
        messageId: input.messageId,
        statusProcessamento: 'remetente_nao_vinculado',
        propriedadeId: null,
        nota: null,
      };
    }

    const candidateProps = [...this.propriedades.values()].filter(
      (p) =>
        p.tenantId === writableMember.tenantId &&
        (writableMember.propriedadesPermitidasIds === null ||
          writableMember.propriedadesPermitidasIds.includes(p.id)),
    );
    const targetProp = input.propriedadeIdOpcional
      ? candidateProps.find((p) => p.id === input.propriedadeIdOpcional)
      : candidateProps[0];

    if (!targetProp) {
      return {
        messageId: input.messageId,
        statusProcessamento: 'remetente_nao_vinculado',
        propriedadeId: null,
        nota: null,
      };
    }

    this.whatsappMessageIds.add(input.messageId);
    const modalidade =
      input.tipoMidia === 'foto_recibo'
        ? ('foto_recibo' as const)
        : input.tipoMidia === 'audio_transcrito'
          ? ('audio_transcricao' as const)
          : ('whatsapp_texto' as const);

    const created = await this.storeMultimodalCardInternal({
      prop: targetProp,
      input: {
        modalidade,
        textoTranscritoOuOcr: input.conteudoTexto,
      },
      canalCaptura: 'whatsapp',
    });

    return {
      messageId: input.messageId,
      statusProcessamento: 'card_criado',
      propriedadeId: targetProp.id,
      nota: created.nota,
    };
  }

  async obterPainelCustosOperacionais(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<PainelCustosOperacionaisDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);

    const espelho = await this.obterEspelhoRebanho(member, propriedadeId);
    const centros = [...this.centrosOperacionais.values()].filter(
      (c) => c.propriedadeId === propriedadeId && c.tenantId === prop.tenantId,
    );
    const lancamentosDespesa = [...this.lancamentos.values()]
      .filter(
        (l) =>
          l.propriedadeId === propriedadeId &&
          l.tenantId === prop.tenantId &&
          l.natureza === 'despesa',
      )
      .map((l) => ({
        categoriaId: l.categoriaId,
        centroOperacionalId: l.centroOperacionalId,
        valorTotal: l.valorTotal,
        compoeLcdpr: l.compoeLcdpr,
      }));
    const insumos = [...this.insumos.values()]
      .filter((i) => i.propriedadeId === propriedadeId && i.tenantId === prop.tenantId)
      .map(({ tenantId: _t, ...pub }) => pub);

    return calcularPainelCustosOperacionais({
      propriedadeId,
      areaTotalHa: prop.areaTotalHa ?? null,
      cabecasAtivasPasto: espelho.totalPastoReal,
      centros,
      lancamentosDespesa,
      insumos,
    });
  }

  async consumirInsumoEstoqueCampo(
    member: TenantMemberContext,
    propriedadeId: string,
    input: ConsumoEstoqueCampoInput,
  ): Promise<ConsumoEstoqueResultDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);

    this.assertSecondaryReferencesBelongToTenant(member, propriedadeId, {
      centroOperacionalId: input.centroOperacionalId,
    });

    if (input.clientMutationId) {
      const existingMut = this.consumosByMutationId.get(input.clientMutationId);
      if (existingMut) {
        if (existingMut.tenantId !== member.tenantId) {
          throw forbiddenOrNotFoundError();
        }
        return {
          ...existingMut.result,
          deduplicadoPorClientMutationId: true,
        };
      }
    }

    const insumo = this.insumos.get(input.insumoId);
    if (
      !insumo ||
      insumo.tenantId !== prop.tenantId ||
      insumo.propriedadeId !== propriedadeId
    ) {
      throw forbiddenOrNotFoundError(
        'Insumo de galpão não encontrado ou pertencente a outra fazenda (bloqueio BOLA/IDOR).',
      );
    }

    const saldoAnterior = Math.round(insumo.saldoAtual * 100) / 100;
    const saldoAtual = Math.max(0, Math.round((saldoAnterior - input.quantidade) * 100) / 100);
    insumo.saldoAtual = saldoAtual;

    const estoqueMinimo = resolveEstoqueMinimoEfetivo(
      insumo.unidadeControle,
      insumo.estoqueMinimo,
    );
    const abaixoDoMinimo = saldoAtual <= estoqueMinimo;
    const movimentacaoId = randomUUID();

    const result: ConsumoEstoqueResultDto = {
      movimentacaoId,
      insumoId: insumo.id,
      nomeInsumo: insumo.nome,
      unidadeControle: insumo.unidadeControle,
      quantidadeConsumida: input.quantidade,
      saldoAnterior,
      saldoAtual,
      estoqueMinimo,
      abaixoDoMinimo,
      deduplicadoPorClientMutationId: false,
    };

    if (input.clientMutationId) {
      this.consumosByMutationId.set(input.clientMutationId, {
        tenantId: prop.tenantId,
        result,
      });
      this.offlineMutationsLog.set(input.clientMutationId, {
        tenantId: prop.tenantId,
        entidadeId: movimentacaoId,
      });
    }

    return result;
  }

  async salvarCertificadoDigitalA1(
    member: TenantMemberContext,
    propriedadeId: string,
    input: UploadCertificadoA1Input,
    vaultMasterKeyHex: string,
  ): Promise<StatusFiscalPropriedadeDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);
    if (member.papel === 'operador_campo') {
      throw forbiddenRoleError(
        'Somente o Proprietário, Gerente ou Financeiro pode cadastrar o Certificado Digital A1 (.pfx).',
      );
    }

    let inspecao;
    try {
      inspecao = inspectCertificatePfxBase64({
        certificadoPfxBase64: input.certificadoPfxBase64,
        senhaCertificado: input.senhaCertificado,
        documentoTitular: input.documentoTitular,
        nomeRazaoSocial: input.nomeRazaoSocial ?? prop.nome,
      });
    } catch (err) {
      throw new AppError(
        400,
        'CERTIFICADO_INVALIDO',
        err instanceof Error
          ? err.message
          : 'Certificado Digital A1 (.pfx) inválido ou senha incorreta.',
      );
    }

    const senhaCifradaVault = encryptSecretVault(input.senhaCertificado, vaultMasterKeyHex);
    const gateway = resolveFiscalGatewayAdapter();
    const docLimpo = input.documentoTitular.replace(/\D/g, '');
    const nomeRazao = (input.nomeRazaoSocial ?? prop.nome).trim();
    const ambiente: AmbienteSefaz = input.ambienteSefaz ?? 'homologacao';

    const syncOut = await gateway.adapter.sincronizarProdutorCertificado({
      tenantId: prop.tenantId,
      inscricaoFiscalId: propriedadeId,
      tipoDocumento: docLimpo.length > 11 ? 'CNPJ' : 'CPF',
      documento: docLimpo,
      inscricaoEstadual: input.inscricaoEstadual ?? 'ISENTO',
      nomeRazaoSocial: nomeRazao,
      uf: prop.uf,
      ambiente,
      certificadoPfxBase64: input.certificadoPfxBase64,
      senhaCertificado: input.senhaCertificado,
    });

    const certId = this.certificadosByProp.get(propriedadeId)?.id ?? randomUUID();
    this.certificadosByProp.set(propriedadeId, {
      id: certId,
      tenantId: prop.tenantId,
      propriedadeId,
      documentoTitular: docLimpo,
      inscricaoEstadual: input.inscricaoEstadual ?? null,
      nomeRazaoSocial: nomeRazao,
      ambienteSefaz: ambiente,
      emitidoParaCn: inspecao.emitidoParaCn,
      serialNumberHex: inspecao.serialNumberHex,
      validoDe: inspecao.validoDe,
      validoAte: inspecao.validoAte,
      status: inspecao.status,
      criptografiaCofre: 'AES-256-GCM',
      senhaCifradaVault,
      gatewayExternalId: syncOut.gatewayExternalId,
    });

    if (!this.conectoresSefazByProp.has(propriedadeId)) {
      this.conectoresSefazByProp.set(propriedadeId, {
        propriedadeId,
        tenantId: prop.tenantId,
        status: 'ativo',
        ultimoNsu: '000000000000000',
        maxNsu: null,
        proximaConsultaPermitidaEm: null,
        ultimaExecucaoEm: null,
      });
    }

    return this.obterStatusFiscalPropriedade(member, propriedadeId);
  }

  async obterStatusFiscalPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<StatusFiscalPropriedadeDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);

    const gateway = resolveFiscalGatewayAdapter();
    const storedCert = this.certificadosByProp.get(propriedadeId) ?? null;
    const conector = this.conectoresSefazByProp.get(propriedadeId) ?? {
      propriedadeId,
      tenantId: prop.tenantId,
      status: 'pausado' as const,
      ultimoNsu: '000000000000000',
      maxNsu: null,
      proximaConsultaPermitidaEm: null,
      ultimaExecucaoEm: null,
    };

    let certPublico: CertificadoFiscalPublicoDto | null = null;
    if (storedCert) {
      const {
        tenantId: _t,
        propriedadeId: _p,
        senhaCifradaVault: _secret,
        gatewayExternalId: _gw,
        ...safePublic
      } = storedCert;
      certPublico = safePublic;
    }

    return {
      propriedadeId,
      certificado: certPublico,
      gatewayAtivo: gateway.adapter.providerName,
      provedorPrimarioPreferido: gateway.provedorPrimarioPreferido,
      fallbackLocalAtivo: gateway.fallbackAtivo,
      conectorSefazDfe: {
        status: conector.status,
        ultimoNsu: conector.ultimoNsu,
        maxNsu: conector.maxNsu,
        proximaConsultaPermitidaEm: conector.proximaConsultaPermitidaEm,
        ultimaExecucaoEm: conector.ultimaExecucaoEm,
      },
    };
  }

  async sincronizarSefazDfeAgora(
    member: TenantMemberContext,
    propriedadeId: string,
    input: SincronizarSefazDfeInput,
  ): Promise<SincronizarSefazDfeResultDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);

    const storedCert = this.certificadosByProp.get(propriedadeId);
    if (!storedCert || storedCert.status !== 'ativo') {
      throw new AppError(
        400,
        'CERTIFICADO_INVALIDO',
        'Cadastre primeiro um Certificado Digital A1 (.pfx) válido para buscar notas na SEFAZ.',
      );
    }

    let conector = this.conectoresSefazByProp.get(propriedadeId);
    if (!conector) {
      conector = {
        propriedadeId,
        tenantId: prop.tenantId,
        status: 'ativo',
        ultimoNsu: '000000000000000',
        maxNsu: null,
        proximaConsultaPermitidaEm: null,
        ultimaExecucaoEm: null,
      };
      this.conectoresSefazByProp.set(propriedadeId, conector);
    }

    if (
      conector.proximaConsultaPermitidaEm &&
      Date.now() < new Date(conector.proximaConsultaPermitidaEm).getTime()
    ) {
      throw new AppError(
        429,
        'SEFAZ_DFE_COOLDOWN_656',
        `Proteção SEFAZ ativa (cStat 656): aguarde a janela mínima de 60 minutos. Próxima busca liberada após ${conector.proximaConsultaPermitidaEm}.`,
      );
    }

    const gateway = resolveFiscalGatewayAdapter();
    const dfeOut = input.simularCstat656
      ? {
          cStat: '656',
          xMotivo: 'Rejeição: Consumo Indevido (aguardar 60 minutos)',
          ultimoNsu: conector.ultimoNsu,
          maxNsu: conector.maxNsu ?? conector.ultimoNsu,
          documentos: [],
        }
      : await gateway.adapter.consultarDistribuicaoDfe({
          ambiente: storedCert.ambienteSefaz,
          documentoInteressado: storedCert.documentoTitular,
          ufAutor: prop.uf,
          ultimoNsu: conector.ultimoNsu,
        });

    let notasNovasIngeridas = 0;
    let notasDeduplicadas = 0;
    for (const doc of dfeOut.documentos) {
      if (!doc.xmlConteudo) continue;
      const parsed = parseNfeXml(doc.xmlConteudo, { perfilFazenda: prop.perfilProdutivo });
      const res = this.storeParsedNotaInternal({
        tenantId: prop.tenantId,
        propriedadeId: prop.id,
        parsed,
        canalCaptura: 'sefaz_dfe',
      });
      if (res.deduplicada) notasDeduplicadas++;
      else notasNovasIngeridas++;
    }

    const janela = calcularJanelaSegurancaSefazDfe({
      cStat: dfeOut.cStat,
      ultimoNsu: dfeOut.ultimoNsu,
      maxNsu: dfeOut.maxNsu,
    });

    conector.ultimoNsu = dfeOut.ultimoNsu;
    conector.maxNsu = dfeOut.maxNsu;
    conector.proximaConsultaPermitidaEm = janela.proximaConsultaPermitidaEm;
    conector.status = janela.statusConectorSugerido;
    conector.ultimaExecucaoEm = new Date().toISOString();

    return {
      propriedadeId,
      gatewayUtilizado: gateway.adapter.providerName,
      cStat: dfeOut.cStat,
      xMotivo: dfeOut.xMotivo,
      ultimoNsu: dfeOut.ultimoNsu,
      maxNsu: dfeOut.maxNsu,
      notasNovasIngeridas,
      notasDeduplicadas,
      aguardarMinutosJanelaSefaz: janela.aguardarMinutos,
      proximaConsultaPermitidaEm: janela.proximaConsultaPermitidaEm,
      statusConector: janela.statusConectorSugerido,
    };
  }

  private assertValidContaCaixaForProperty(
    prop: StoredPropriedade,
    contaCaixaId: string,
  ): ContaCaixaDto {
    const conta = this.contasCaixa.get(contaCaixaId);
    if (
      !conta ||
      conta.tenantId !== prop.tenantId ||
      (conta.propriedadeId !== null && conta.propriedadeId !== prop.id)
    ) {
      throw forbiddenOrNotFoundError(
        'Conta bancária não encontrada ou pertencente a outra fazenda (bloqueio BOLA/IDOR).',
      );
    }
    return conta;
  }

  async gerarExtratoOfxExemplo(
    member: TenantMemberContext,
    propriedadeId: string,
    contaCaixaId: string,
    banco: BancoRuralHomologado,
  ): Promise<{ banco: BancoRuralHomologado; conteudoOfx: string }> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);
    this.assertValidContaCaixaForProperty(prop, contaCaixaId);

    const parcelasPendentes = [...this.parcelas.values()]
      .filter(
        (p) =>
          p.propriedadeId === propriedadeId &&
          p.tenantId === prop.tenantId &&
          p.status === 'pendente',
      )
      .flatMap((p) => {
        const lanc = this.lancamentos.get(p.lancamentoId);
        if (!lanc || (lanc.natureza !== 'despesa' && lanc.natureza !== 'receita')) {
          return [];
        }
        return [
          {
            id: p.id,
            descricao: lanc.descricao,
            dataVencimento: p.dataVencimento,
            valorLiquido: calcularLiquidoParcela({
              valorParcela: p.valorParcela,
              jurosMulta: p.jurosMulta,
              desconto: p.desconto,
              valorRetencaoImposto: p.valorRetencaoImposto,
            }),
            natureza: lanc.natureza,
          },
        ];
      });

    return {
      banco,
      conteudoOfx: gerarOfxExemploRural({ banco, parcelasPendentes }),
    };
  }

  async importarExtratoBancario(
    member: TenantMemberContext,
    propriedadeId: string,
    contaCaixaId: string,
    input: ImportarExtratoInput,
  ): Promise<ImportarExtratoResultDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);
    this.assertValidContaCaixaForProperty(prop, contaCaixaId);

    const parsedItens = parseExtratoBancarioRural(
      input.conteudoArquivo,
      input.tipoArquivo,
      input.banco,
    );
    if (parsedItens.length === 0) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Nenhuma movimentação financeira válida encontrada no arquivo OFX/CSV enviado.',
      );
    }

    const fitIdsExistentes = new Set(
      [...this.extratosBancarios.values()]
        .filter((e) => e.tenantId === prop.tenantId && e.contaCaixaId === contaCaixaId)
        .map((e) => e.fitId),
    );

    let itensNovosImportados = 0;
    let itensDuplicadosIgnorados = 0;

    for (const item of parsedItens) {
      if (fitIdsExistentes.has(item.fitId)) {
        itensDuplicadosIgnorados++;
        continue;
      }
      fitIdsExistentes.add(item.fitId);
      const id = randomUUID();
      this.extratosBancarios.set(id, {
        id,
        tenantId: prop.tenantId,
        propriedadeId,
        contaCaixaId,
        bancoOrigem: input.banco,
        fitId: item.fitId,
        dataTransacao: item.dataTransacao,
        tipoTransacao: item.tipoTransacao,
        valor: item.valor,
        memo: item.memo,
        documentoReferencia: item.documentoReferencia ?? null,
        statusConciliacao: 'pendente',
        parcelaVinculadaId: null,
        lancamentoGeradoId: null,
      });
      itensNovosImportados++;
    }

    const pendencias = await this.listarPendenciasConciliacao(
      member,
      propriedadeId,
      contaCaixaId,
    );

    return {
      propriedadeId,
      contaCaixaId,
      banco: input.banco,
      itensNovosImportados,
      itensDuplicadosIgnorados,
      pendentesConciliacao: pendencias.itens,
    };
  }

  async listarPendenciasConciliacao(
    member: TenantMemberContext,
    propriedadeId: string,
    contaCaixaId: string,
  ): Promise<{ contaCaixaId: string; itens: ItemExtratoPersistidoDto[] }> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);
    this.assertValidContaCaixaForProperty(prop, contaCaixaId);

    const pendentesBanco = [...this.extratosBancarios.values()].filter(
      (e) =>
        e.tenantId === prop.tenantId &&
        e.contaCaixaId === contaCaixaId &&
        e.statusConciliacao === 'pendente',
    );

    const parcelasPendentes = [...this.parcelas.values()]
      .filter(
        (p) =>
          p.propriedadeId === propriedadeId &&
          p.tenantId === prop.tenantId &&
          p.status === 'pendente',
      )
      .flatMap((p) => {
        const lanc = this.lancamentos.get(p.lancamentoId);
        if (!lanc || (lanc.natureza !== 'despesa' && lanc.natureza !== 'receita')) {
          return [];
        }
        return [
          {
            id: p.id,
            lancamentoId: lanc.id,
            descricaoLancamento: lanc.descricao,
            dataVencimento: p.dataVencimento,
            valorParcela: p.valorParcela,
            valorRetencaoImposto: p.valorRetencaoImposto,
            natureza: lanc.natureza,
            categoriaId: lanc.categoriaId,
          },
        ];
      });

    const sugestoes = conciliarExtratoComParcelas({
      extratoItens: pendentesBanco.map((e) => ({
        fitId: e.fitId,
        dataTransacao: e.dataTransacao,
        tipoTransacao: e.tipoTransacao,
        valor: e.valor,
        memo: e.memo,
        documentoReferencia: e.documentoReferencia ?? undefined,
      })),
      parcelasPendentes,
    });
    const sugestaoPorFitId = new Map(sugestoes.map((s) => [s.fitId, s]));

    return {
      contaCaixaId,
      itens: pendentesBanco.map((e) => ({
        id: e.id,
        contaCaixaId: e.contaCaixaId,
        bancoOrigem: e.bancoOrigem,
        fitId: e.fitId,
        dataTransacao: e.dataTransacao,
        tipoTransacao: e.tipoTransacao,
        valor: e.valor,
        memo: e.memo,
        documentoReferencia: e.documentoReferencia,
        statusConciliacao: e.statusConciliacao,
        sugestaoMatch: sugestaoPorFitId.get(e.fitId) ?? {
          fitId: e.fitId,
          dataTransacao: e.dataTransacao,
          tipoTransacao: e.tipoTransacao,
          valor: e.valor,
          memo: e.memo,
          parcelaCorrespondenteId: null,
          descricaoParcela: null,
          confianca: 'sem_correspondencia',
          motivoMatch: 'Sem correspondência automática',
          categoriaSugeridaId: null,
        },
      })),
    };
  }

  async confirmarConciliacaoLote(
    member: TenantMemberContext,
    propriedadeId: string,
    input: ConciliarLoteInput,
  ): Promise<ConfirmarConciliacaoLoteResultDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);
    this.assertValidContaCaixaForProperty(prop, input.contaCaixaId);

    let processadosCount = 0;
    let parcelasBaixadasCount = 0;
    let lancamentosAvulsosCriadosCount = 0;

    for (const cmd of input.itens) {
      const storedItem = [...this.extratosBancarios.values()].find(
        (e) =>
          e.tenantId === prop.tenantId &&
          e.contaCaixaId === input.contaCaixaId &&
          e.fitId === cmd.fitId,
      );
      if (!storedItem || storedItem.statusConciliacao !== 'pendente') {
        continue;
      }

      if (cmd.parcelaId) {
        const parcela = this.parcelas.get(cmd.parcelaId);
        if (
          !parcela ||
          parcela.tenantId !== prop.tenantId ||
          parcela.propriedadeId !== propriedadeId
        ) {
          throw forbiddenOrNotFoundError(
            'Parcela informada não pertence a esta propriedade (bloqueio BOLA/IDOR).',
          );
        }
        await this.baixarParcelaFinanceira(member, parcela.id, {
          dataPagamento: storedItem.dataTransacao,
          contaCaixaId: input.contaCaixaId,
          formaPagamento: 'transferencia',
          jurosMulta: parcela.jurosMulta,
          desconto: parcela.desconto,
          valorRetencaoImposto: parcela.valorRetencaoImposto,
          detalheRetencaoImposto:
            parcela.valorRetencaoImposto > 0 ? { funrural: parcela.valorRetencaoImposto } : {},
        });
        storedItem.statusConciliacao = 'conciliado';
        storedItem.parcelaVinculadaId = parcela.id;
        parcelasBaixadasCount++;
        processadosCount++;
        continue;
      }

      if (cmd.criarLancamentoAvulso) {
        const categoriaPadrao =
          cmd.categoriaId ??
          (storedItem.tipoTransacao === 'credito'
            ? CATEGORIA_IDS.VENDA_GRAOS_SAFRA
            : CATEGORIA_IDS.ENERGIA_INTERNET_ESCRITORIO);
        const natureza = storedItem.tipoTransacao === 'credito' ? 'receita' : 'despesa';
        const lanc = await this.criarLancamentoFinanceiro(member, {
          propriedadeId,
          natureza,
          origem: 'manual',
          categoriaId: categoriaPadrao,
          centroOperacionalId: cmd.centroOperacionalId ?? null,
          descricao: cmd.descricao?.trim() || storedItem.memo,
          dataCompetencia: storedItem.dataTransacao,
          quantidade: 1,
          unidade: 'un',
          valorUnitario: storedItem.valor,
          valorTotal: storedItem.valor,
          parcelas: [
            {
              numeroParcela: 1,
              totalParcelas: 1,
              dataVencimento: storedItem.dataTransacao,
              dataPagamento: storedItem.dataTransacao,
              valorParcela: storedItem.valor,
              jurosMulta: 0,
              desconto: 0,
              valorRetencaoImposto: 0,
              detalheRetencaoImposto: {},
              valorPago: storedItem.valor,
              status: 'pago',
              formaPagamento: 'transferencia',
              contaCaixaId: input.contaCaixaId,
            },
          ],
        });
        storedItem.statusConciliacao = 'conciliado';
        storedItem.lancamentoGeradoId = lanc.id;
        storedItem.parcelaVinculadaId = lanc.parcelas[0]?.id ?? null;
        lancamentosAvulsosCriadosCount++;
        processadosCount++;
      }
    }

    return {
      propriedadeId,
      contaCaixaId: input.contaCaixaId,
      processadosCount,
      parcelasBaixadasCount,
      lancamentosAvulsosCriadosCount,
    };
  }

  async listarContratosBarter(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<PainelContratosBarterDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);

    const contratos = [...this.contratosBarter.values()]
      .filter((c) => c.propriedadeId === propriedadeId && c.tenantId === prop.tenantId)
      .map(({ tenantId: _t, ...pub }) => pub);

    const espelho = await this.obterEspelhoRebanho(member, propriedadeId);
    const previsaoMap: Record<string, number> = {};
    if (espelho.totalPastoReal > 0) {
      // Estimativa conservadora de 18@ por cabeça no rebanho para referência visual de trava
      previsaoMap['Boi Gordo'] = espelho.totalPastoReal * 18;
      previsaoMap['boi gordo'] = espelho.totalPastoReal * 18;
    }
    if (prop.areaTotalHa && prop.areaTotalHa > 0) {
      previsaoMap['Soja Comercial'] = Math.round(prop.areaTotalHa * 60);
      previsaoMap['soja comercial'] = Math.round(prop.areaTotalHa * 60);
    }

    const posicao = calcularPosicaoContratosBarter({
      contratos: contratos.map((c) => ({
        ...c,
        precoFixadoUnitario: c.precoFixadoUnitario ?? undefined,
        valorTotalEstimado: c.valorTotalEstimado ?? undefined,
        observacoes: c.observacoes ?? undefined,
      })),
      previsaoProducaoOuEstoquePorProduto: previsaoMap,
    });

    return {
      propriedadeId,
      contratos,
      posicao,
    };
  }

  async criarContratoBarter(
    member: TenantMemberContext,
    input: ContratoProducaoBarterCreateInput,
  ): Promise<ContratoBarterDto> {
    const prop = this.propriedades.get(input.propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);

    const valorEstimado =
      input.valorTotalEstimado ??
      (input.precoFixadoUnitario
        ? Number((input.precoFixadoUnitario * input.quantidadeComprometida).toFixed(2))
        : null);

    const stored: StoredContratoBarter = {
      id: randomUUID(),
      tenantId: prop.tenantId,
      propriedadeId: prop.id,
      tipo: input.tipo,
      numeroContrato: input.numeroContrato.trim(),
      parceiroNome: input.parceiroNome.trim(),
      produtoAgro: input.produtoAgro.trim(),
      unidadeFisica: input.unidadeFisica.trim(),
      quantidadeComprometida: input.quantidadeComprometida,
      precoFixadoUnitario: input.precoFixadoUnitario ?? null,
      valorTotalEstimado: valorEstimado,
      dataVencimentoEntrega: input.dataVencimentoEntrega,
      status: 'ativo',
      observacoes: input.observacoes?.trim() ?? null,
    };
    this.contratosBarter.set(stored.id, stored);
    const { tenantId: _t, ...pub } = stored;
    return pub;
  }

  async atualizarStatusContratoBarter(
    member: TenantMemberContext,
    propriedadeId: string,
    contratoId: string,
    status: StatusContratoBarter,
  ): Promise<ContratoBarterDto> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenantId, prop.id);

    const stored = this.contratosBarter.get(contratoId);
    if (
      !stored ||
      stored.tenantId !== prop.tenantId ||
      stored.propriedadeId !== propriedadeId
    ) {
      throw forbiddenOrNotFoundError();
    }

    stored.status = status;
    const { tenantId: _t, ...pub } = stored;
    return pub;
  }

  async obterAssinaturaTenant(member: TenantMemberContext): Promise<SubscriptionSummaryDto> {
    const sub = this.ensureSubscriptionForTenant(member.tenantId);
    return this.toSubscriptionDto(sub);
  }

  async registrarPreapprovalMercadoPago(
    member: TenantMemberContext,
    params: {
      planName: PlanoAssinatura;
      mpPreapprovalId: string;
      mpPayerId?: string | null;
      status?: SubscriptionStatus;
    },
  ): Promise<SubscriptionSummaryDto> {
    const sub = this.ensureSubscriptionForTenant(member.tenantId);
    sub.planName = params.planName;
    sub.mpPreapprovalId = params.mpPreapprovalId;
    if (params.mpPayerId !== undefined) sub.mpPayerId = params.mpPayerId;
    if (params.status !== undefined) sub.status = params.status;
    sub.updatedAt = new Date().toISOString();
    return this.toSubscriptionDto(sub);
  }

  async atualizarAssinaturaPorWebhookMercadoPago(params: {
    mpPreapprovalId?: string;
    tenantId?: string;
    mpPayerId?: string;
    status: SubscriptionStatus;
  }): Promise<SubscriptionSummaryDto | null> {
    let target: StoredSubscription | undefined;
    if (params.tenantId) {
      target = this.ensureSubscriptionForTenant(params.tenantId);
    } else if (params.mpPreapprovalId) {
      target = [...this.subscriptionsByTenant.values()].find(
        (s) => s.mpPreapprovalId === params.mpPreapprovalId,
      );
    }
    if (!target) return null;

    target.status = params.status;
    if (params.mpPreapprovalId) target.mpPreapprovalId = params.mpPreapprovalId;
    if (params.mpPayerId) target.mpPayerId = params.mpPayerId;
    if (params.status === 'active') {
      target.currentPeriodEnd = new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000,
      ).toISOString();
    }
    target.updatedAt = new Date().toISOString();
    return this.toSubscriptionDto(target);
  }

  async atualizarPermissaoSuporteLgpd(
    member: TenantMemberContext,
    propriedadeId: string,
    allowSupportAccess: boolean,
  ): Promise<{ tenantId: string; propriedadeId: string; allowSupportAccess: boolean }> {
    const prop = this.propriedades.get(propriedadeId);
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenantId, prop.id);
    if (member.papel === 'contador') {
      throw forbiddenRoleError();
    }

    this.tenantAllowSupportAccess.set(prop.tenantId, allowSupportAccess);
    for (const p of this.propriedades.values()) {
      if (p.tenantId === prop.tenantId) {
        p.allowSupportAccess = allowSupportAccess;
      }
    }

    return {
      tenantId: prop.tenantId,
      propriedadeId: prop.id,
      allowSupportAccess,
    };
  }

  async listarContasSuperAdmin(principal: AuthPrincipal): Promise<AdminAccountSummaryDto[]> {
    assertIsSuperAdmin(principal);
    const items: AdminAccountSummaryDto[] = [];

    for (const prop of this.propriedades.values()) {
      const subDto = this.toSubscriptionDto(this.ensureSubscriptionForTenant(prop.tenantId));
      const allow = this.tenantAllowSupportAccess.get(prop.tenantId) ?? prop.allowSupportAccess ?? true;

      let ownerUserId: string | null = null;
      for (const [uid, memberships] of this.membershipsByUser.entries()) {
        if (memberships.some((m) => m.tenantId === prop.tenantId && m.papel === 'proprietario')) {
          ownerUserId = uid;
          break;
        }
      }

      let ownerPrincipal: AuthPrincipal | undefined;
      if (ownerUserId) {
        for (const p of this.tokens.values()) {
          if (p.usuarioId === ownerUserId) {
            ownerPrincipal = p;
            break;
          }
        }
      }

      items.push({
        tenantId: prop.tenantId,
        propriedadeId: prop.id,
        nomeFazenda: prop.nome,
        municipio: prop.municipio,
        uf: prop.uf,
        nomeProdutor: ownerPrincipal?.nomeCompleto ?? 'Produtor Titular',
        email: ownerPrincipal?.email ?? `${prop.emailInboundSlug}@olho.agro`,
        cpfCnpj: prop.cpfCnpjTitular ?? null,
        subscriptionStatus: subDto.status,
        planName: subDto.planName,
        trialEndsAt: subDto.trialEndsAt,
        daysRemaining: subDto.daysRemaining,
        allowSupportAccess: allow,
        createdAt: prop.createdAtIso ?? new Date().toISOString(),
      });
    }

    return items;
  }

  async listarAuditLogsSuperAdmin(principal: AuthPrincipal): Promise<AdminAuditLogDto[]> {
    assertIsSuperAdmin(principal);
    return [...this.adminAuditLogs];
  }

  async registrarImpersonationSuperAdmin(
    principal: AuthPrincipal,
    input: {
      targetTenantId: string;
      targetUserId?: string | null;
      reason: string;
      ipAddress?: string | null;
    },
  ): Promise<AdminImpersonationSessionDto> {
    assertIsSuperAdmin(principal);

    const prop = [...this.propriedades.values()].find(
      (p) => p.tenantId === input.targetTenantId,
    );
    if (!prop) {
      throw forbiddenPropertyError('Fazenda/conta solicitada não encontrada.');
    }

    const allow = this.tenantAllowSupportAccess.get(prop.tenantId) ?? prop.allowSupportAccess ?? true;
    if (!allow) {
      throw lgpdSupportAccessRevokedError();
    }

    let ownerPrincipal: AuthPrincipal | undefined;
    for (const [uid, memberships] of this.membershipsByUser.entries()) {
      if (memberships.some((m) => m.tenantId === prop.tenantId && m.papel === 'proprietario')) {
        for (const p of this.tokens.values()) {
          if (p.usuarioId === uid) {
            ownerPrincipal = p;
            break;
          }
        }
        break;
      }
    }

    const nowIso = new Date().toISOString();
    const auditLogId = randomUUID();
    this.adminAuditLogs.unshift({
      id: auditLogId,
      adminId: principal.usuarioId,
      adminEmail: principal.email,
      targetUserId: input.targetUserId ?? ownerPrincipal?.usuarioId ?? null,
      targetTenantId: prop.tenantId,
      nomeFazenda: prop.nome,
      action: 'impersonate_start',
      reason: input.reason.trim(),
      ipAddress: input.ipAddress ?? null,
      createdAt: nowIso,
    });

    return {
      auditLogId,
      targetTenantId: prop.tenantId,
      targetPropriedadeId: prop.id,
      nomeFazenda: prop.nome,
      nomeProdutor: ownerPrincipal?.nomeCompleto ?? 'Produtor Titular',
      emailProdutor: ownerPrincipal?.email ?? `${prop.emailInboundSlug}@olho.agro`,
      allowSupportAccess: allow,
      startedAt: nowIso,
    };
  }
}
