import { randomUUID } from 'node:crypto';
import {
  type Json,
  type OlhoSupabaseClient,
  createOlhoServiceClient,
  createOlhoUserClient,
  encryptSecretVault,
} from '@olho/database';
import {
  type ArquivoLcdprResult,
  type NormalizedInboundEmail,
  type ParsedNfeDocument,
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
  type ParticipanteExploracaoInput,
  type PlanoAssinatura,
  type PropriedadeUpdateConfigInput,
  type SincronizarAdapecInput,
  type SincronizarSefazDfeInput,
  type StatusContratoBarter,
  type StatusTriagemDocumento,
  type SubscriptionStatus,
  type UploadCertificadoA1Input,
  type WhatsappWebhookPayloadInput,
  calcularLiquidoParcela,
  slugifyEmailInboundFazenda,
} from '@olho/shared';
import {
  type AuthPrincipal,
  type TenantMemberContext,
  assertCanReadProperty,
  assertCanWriteProperty,
  assertIsSuperAdmin,
  assertIsTenantOwner,
} from '../auth/auth-context.js';
import {
  AppError,
  forbiddenOrNotFoundError,
  forbiddenPropertyError,
  forbiddenRoleError,
  lgpdSupportAccessRevokedError,
} from '../errors.js';
import {
  computeSubscriptionDaysRemaining,
  isSubscriptionWriteAllowed,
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

export interface SupabaseRepoConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  serviceRoleKey: string;
}

export class SupabaseOlhoRepository implements OlhoRepository {
  private readonly serviceClient: OlhoSupabaseClient;

  constructor(private readonly config: SupabaseRepoConfig) {
    this.serviceClient = createOlhoServiceClient({
      supabaseUrl: config.supabaseUrl,
      serviceRoleKey: config.serviceRoleKey,
    });
  }

  private userClient(member: TenantMemberContext): OlhoSupabaseClient {
    return createOlhoUserClient({
      supabaseUrl: this.config.supabaseUrl,
      supabaseAnonKey: this.config.supabaseAnonKey,
      accessToken: member.rawAccessToken,
    });
  }

  private mapNotaCard(row: {
    id: string;
    tenant_id: string;
    propriedade_id: string;
    chave_acesso: string | null;
    numero_nota: number | null;
    serie: number | null;
    data_emissao: string | null;
    emitente_nome: string | null;
    emitente_documento: string | null;
    valor_total: number;
    status_triagem: StatusTriagemDocumento;
    canal_captura: CanalCapturaFiscal;
    resumo_amigavel_ia: Json;
  }): NotaCard1ToqueDto {
    const resumo =
      typeof row.resumo_amigavel_ia === 'object' && row.resumo_amigavel_ia !== null
        ? (row.resumo_amigavel_ia as Record<string, unknown>)
        : {};
    const catId =
      typeof resumo.categoriaPrincipalSugeridaId === 'string'
        ? resumo.categoriaPrincipalSugeridaId
        : CATEGORIA_IDS.FERRAMENTAS_GERAIS_GALPAO;

    return {
      id: row.id,
      tenantId: row.tenant_id,
      propriedadeId: row.propriedade_id,
      chaveAcesso: row.chave_acesso,
      numeroNota: row.numero_nota,
      serie: row.serie,
      dataEmissao: row.data_emissao,
      emitenteNome: row.emitente_nome,
      emitenteDocumento: row.emitente_documento,
      valorTotal: Number(row.valor_total),
      statusTriagem: row.status_triagem,
      canalCaptura: row.canal_captura,
      categoriaPrincipalSugeridaId: catId,
      resumoAmigavel: {
        tituloCurto: String(resumo.tituloCurto ?? `NF ${row.numero_nota ?? ''}`),
        textoExplicativo: String(resumo.textoExplicativo ?? ''),
        categoriaPrincipalNome: String(resumo.categoriaPrincipalNome ?? 'Despesas Gerais'),
        quantidadeParcelas: Number(resumo.quantidadeParcelas ?? 1),
        primeiroVencimento: String(
          resumo.primeiroVencimento ?? new Date().toISOString().slice(0, 10),
        ),
      },
    };
  }

  private async ingestParsedNotaWithClient(params: {
    db: OlhoSupabaseClient;
    tenantId: string;
    propriedadeId: string;
    parsed: ParsedNfeDocument;
    canalCaptura: CanalCapturaFiscal;
  }): Promise<IngerirNotaResultDto> {
    // 1. Verifica deduplicação matemática pela chave de 44 dígitos
    const { data: existingRows } = await params.db
      .from('documentos_fiscais')
      .select('*')
      .eq('tenant_id', params.tenantId)
      .eq('chave_acesso', params.parsed.chaveAcesso)
      .limit(1);

    if (existingRows && existingRows.length > 0) {
      return {
        deduplicada: true,
        nota: this.mapNotaCard(existingRows[0]!),
      };
    }

    // 2. Verifica memória de aprendizado do fornecedor
    let categoriaSugerida = params.parsed.categoriaPrincipalSugeridaId;
    if (params.parsed.emitente.documento) {
      const { data: parceiros } = await params.db
        .from('parceiros')
        .select('categoria_padrao_id')
        .eq('tenant_id', params.tenantId)
        .eq('documento', params.parsed.emitente.documento)
        .limit(1);
      if (parceiros?.[0]?.categoria_padrao_id) {
        categoriaSugerida = parceiros[0].categoria_padrao_id;
      }
    }

    const catMeta = CATEGORIAS_PADRAO_OLHO.find((c) => c.id === categoriaSugerida);
    const resumoJson: Json = {
      ...params.parsed.resumoAmigavel,
      categoriaPrincipalSugeridaId: categoriaSugerida,
      categoriaPrincipalNome:
        catMeta?.nomeExibicao ?? params.parsed.resumoAmigavel.categoriaPrincipalNome,
      duplicatas: params.parsed.duplicatas.map((d) => ({
        numeroParcela: d.numeroParcela,
        identificadorDuplicata: d.identificadorDuplicata,
        dataVencimento: d.dataVencimento,
        valorParcela: d.valorParcela,
      })),
    };

    const { data: docInserido, error: docErr } = await params.db
      .from('documentos_fiscais')
      .insert({
        tenant_id: params.tenantId,
        propriedade_id: params.propriedadeId,
        direcao: 'entrada',
        modelo: params.parsed.modelo,
        chave_acesso: params.parsed.chaveAcesso,
        hash_arquivo_sha256: params.parsed.hashArquivoSha256,
        canal_captura: params.canalCaptura,
        numero_nota: params.parsed.numeroNota,
        serie: params.parsed.serie,
        data_emissao: params.parsed.dataEmissao,
        natureza_operacao: params.parsed.naturezaOperacao,
        cfop_principal: params.parsed.cfopPrincipal,
        emitente_documento: params.parsed.emitente.documento,
        emitente_nome:
          params.parsed.emitente.nomeFantasia ?? params.parsed.emitente.nomeRazaoSocial,
        emitente_ie: params.parsed.emitente.inscricaoEstadual,
        emitente_uf: params.parsed.emitente.uf,
        destinatario_documento: params.parsed.destinatario.documento,
        destinatario_nome: params.parsed.destinatario.nomeRazaoSocial,
        destinatario_ie: params.parsed.destinatario.inscricaoEstadual,
        destinatario_uf: params.parsed.destinatario.uf,
        valor_produtos: params.parsed.valores.valorProdutos,
        valor_frete: params.parsed.valores.valorFrete,
        valor_seguro: params.parsed.valores.valorSeguro,
        valor_desconto: params.parsed.valores.valorDesconto,
        valor_funrural_retido: params.parsed.valores.valorFunruralRetido,
        valor_total: params.parsed.valores.valorTotal,
        status_sefaz: 'xml_completo',
        status_triagem: 'aguardando_confirmacao',
        protocolo_autorizacao: params.parsed.protocoloAutorizacao,
        resumo_amigavel_ia: resumoJson,
      })
      .select('*')
      .single();

    if (docErr || !docInserido) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao persistir documento fiscal.');
    }

    const itensPayload = params.parsed.itens.map((it) => ({
      tenant_id: params.tenantId,
      documento_fiscal_id: docInserido.id,
      numero_item: it.numeroItem,
      codigo_produto_fornecedor: it.codigoProdutoFornecedor,
      ean_gtin: it.eanGtin,
      descricao_original: it.descricaoOriginal,
      ncm: it.ncm,
      cfop: it.cfop,
      unidade_comercial: it.unidadeComercial,
      quantidade_comercial: it.quantidadeComercial,
      valor_unitario: it.valorUnitario,
      valor_total: it.valorTotal,
      categoria_sugerida_id: it.categoriaSugeridaId,
      gera_entrada_estoque: it.geraEntradaEstoque,
    }));

    await params.db.from('documento_fiscal_itens').insert(itensPayload);

    return {
      deduplicada: false,
      nota: this.mapNotaCard(docInserido),
    };
  }

  async executarOnboarding(
    principal: AuthPrincipal,
    input: OnboardingCreateInput,
    inboundDomain: string,
  ): Promise<OnboardingResultDto> {
    if (principal.rawAccessToken && !input.criarFazendaModelo) {
      const userDb = createOlhoUserClient({
        supabaseUrl: this.config.supabaseUrl,
        supabaseAnonKey: this.config.supabaseAnonKey,
        accessToken: principal.rawAccessToken,
      });

      const { data: rpcRes, error: rpcErr } = await userDb.rpc(
        'rpc_onboarding_criar_conta_fazenda',
        {
          p_nome_tenant: input.nomeTenant,
          p_nome_propriedade: input.nomePropriedade,
          p_uf: input.uf,
          p_municipio: input.municipio ?? null,
          p_perfil_produtivo: input.perfilProdutivo,
          p_modo_interface: input.modoInterface,
          p_email_inbound_slug: input.emailInboundSlug ?? null,
          p_criar_fazenda_modelo: false,
          p_cpf_cnpj_titular: input.cpfCnpjTitular ?? null,
          p_allow_support_access: input.allowSupportAccess ?? true,
          p_tipo_exploracao: input.tipoExploracao,
          p_participacao_titular_pct: input.participacaoTitularPct,
          p_participantes_exploracao: input.participantesExploracao.map((pt) => ({
            cpf_cnpj: pt.cpfCnpj,
            nome_razao_social: pt.nomeRazaoSocial,
            tipo_vinculo: pt.tipoVinculo,
            percentual: pt.percentual,
          })),
        },
      );

      if (!rpcErr && rpcRes && typeof rpcRes === 'object') {
        const resObj = rpcRes as Record<string, string>;
        const tenantId = String(resObj.tenantId);
        const propriedadeId = String(resObj.propriedadeId);
        const slug = String(resObj.emailInboundSlug);
        const contaBancoId = String(resObj.contaBancoId);
        const contaMaoId = String(resObj.contaMaoId);

        return {
          tenantId,
          propriedade: {
            id: propriedadeId,
            tenantId,
            nome: input.nomePropriedade,
            municipio: input.municipio ?? null,
            uf: input.uf,
            areaTotalHa: input.areaTotalHa ?? null,
            perfilProdutivo: input.perfilProdutivo,
            modoInterface: input.modoInterface,
            emailInboundSlug: slug,
            emailInboundEndereco: `${slug}@${inboundDomain}`,
            modeloDemonstracao: false,
            estoqueAtivo: input.modoInterface === 'completo',
            estoqueConferenciaInicialPendente: true,
            allowSupportAccess: input.allowSupportAccess ?? true,
          },
          contasCaixa: [
            {
              id: contaBancoId,
              tenantId,
              propriedadeId,
              nome: 'Conta Banco Principal',
              tipo: 'banco',
              saldoInicial: 0,
              saldoAtualEstimado: 0,
            },
            {
              id: contaMaoId,
              tenantId,
              propriedadeId,
              nome: 'Caixa na Mão do Gerente/Vaqueiro',
              tipo: 'suprimento_caixa',
              saldoInicial: 0,
              saldoAtualEstimado: 0,
            },
          ],
          centrosOperacionaisCriados: [],
          notasDemonstracaoPendentes: [],
        };
      }
    }

    const baseSlug = input.emailInboundSlug ?? slugifyEmailInboundFazenda(input.nomePropriedade);
    const { data: slugCheck } = await this.serviceClient
      .from('propriedades')
      .select('id')
      .eq('email_inbound_slug', baseSlug)
      .limit(1);
    const finalSlug =
      slugCheck && slugCheck.length > 0 ? `${baseSlug}-${randomUUID().slice(0, 6)}` : baseSlug;

    // Garante existência de perfis_usuarios
    await this.serviceClient.from('perfis_usuarios').upsert({
      id: principal.usuarioId,
      nome_completo: principal.nomeCompleto ?? principal.email?.split('@')[0] ?? 'Produtor Rural',
    });

    const { data: tenantRow, error: tErr } = await this.serviceClient
      .from('tenants')
      .insert({ nome: input.nomeTenant, plano: 'essencial' })
      .select('*')
      .single();
    if (tErr || !tenantRow) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Não foi possível criar a organização rural.');
    }

    await this.serviceClient.from('membros_tenant').insert({
      tenant_id: tenantRow.id,
      usuario_id: principal.usuarioId,
      papel: 'proprietario',
      propriedades_ids: null,
    });

    const { data: propRow, error: pErr } = await this.serviceClient
      .from('propriedades')
      .insert({
        tenant_id: tenantRow.id,
        nome: input.nomePropriedade,
        municipio: input.municipio ?? null,
        uf: input.uf,
        area_total_ha: input.areaTotalHa ?? null,
        perfil_produtivo: input.perfilProdutivo,
        modo_interface: input.modoInterface,
        email_inbound_slug: finalSlug,
        tipo_exploracao: input.tipoExploracao,
        participacao_titular_pct: input.participacaoTitularPct,
        participantes_exploracao: input.participantesExploracao.map((pt) => ({
          cpf_cnpj: pt.cpfCnpj,
          nome_razao_social: pt.nomeRazaoSocial,
          tipo_vinculo: pt.tipoVinculo,
          percentual: pt.percentual,
        })),
        modelo_demonstracao: input.criarFazendaModelo,
      })
      .select('*')
      .single();

    if (pErr || !propRow) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Não foi possível registrar a fazenda inicial.');
    }

    if (input.participantesExploracao.length > 0) {
      await this.serviceClient.from('propriedade_participantes').insert(
        input.participantesExploracao.map((pt) => ({
          tenant_id: tenantRow.id,
          propriedade_id: propRow.id,
          cpf_cnpj: pt.cpfCnpj,
          nome_razao_social: pt.nomeRazaoSocial,
          tipo_vinculo: pt.tipoVinculo,
          percentual: pt.percentual,
        })),
      );
    }

    const saldoBanco = input.criarFazendaModelo ? 45_000 : 0;
    const saldoSuprimento = input.criarFazendaModelo ? 1_500 : 0;

    const { data: contasRows } = await this.serviceClient
      .from('contas_caixa')
      .insert([
        {
          tenant_id: tenantRow.id,
          propriedade_id: propRow.id,
          nome: 'Conta Banco Principal',
          tipo: 'banco',
          saldo_inicial: saldoBanco,
          padrao: true,
        },
        {
          tenant_id: tenantRow.id,
          propriedade_id: propRow.id,
          nome: 'Caixa na Mão do Gerente/Vaqueiro',
          tipo: 'suprimento_caixa',
          saldo_inicial: saldoSuprimento,
          padrao: false,
        },
      ])
      .select('*');

    const centrosCriados: CentroOperacionalDto[] = [];
    const notasDemo: NotaCard1ToqueDto[] = [];

    if (input.criarFazendaModelo) {
      const { data: centrosRows } = await this.serviceClient
        .from('centros_operacionais')
        .insert([
          {
            tenant_id: tenantRow.id,
            propriedade_id: propRow.id,
            tipo: input.perfilProdutivo === 'lavoura' ? 'talhao_lavoura' : 'pasto',
            nome: input.perfilProdutivo === 'lavoura' ? 'Talhão Sede 01' : 'Pasto Mombaça 01',
            area_ha: 48,
          },
          {
            tenant_id: tenantRow.id,
            propriedade_id: propRow.id,
            tipo: 'maquina_implemento',
            nome: 'Trator MF 292',
            metadados: { horimetro_atual: 3420 },
          },
        ])
        .select('*');

      for (const c of centrosRows ?? []) {
        centrosCriados.push({
          id: c.id,
          tenantId: c.tenant_id,
          propriedadeId: c.propriedade_id,
          tipo: c.tipo,
          nome: c.nome,
          areaHa: c.area_ha,
        });
      }

      const { salMineralXml, dieselS10Xml } = buildDemoSandboxNfeXmls(propRow.id);
      const r1 = await this.ingestParsedNotaWithClient({
        db: this.serviceClient,
        tenantId: tenantRow.id,
        propriedadeId: propRow.id,
        parsed: parseNfeXml(salMineralXml, { perfilFazenda: input.perfilProdutivo }),
        canalCaptura: 'inbound_email',
      });
      const r2 = await this.ingestParsedNotaWithClient({
        db: this.serviceClient,
        tenantId: tenantRow.id,
        propriedadeId: propRow.id,
        parsed: parseNfeXml(dieselS10Xml, { perfilFazenda: input.perfilProdutivo }),
        canalCaptura: 'sefaz_dfe',
      });
      notasDemo.push(r1.nota, r2.nota);

      if (input.perfilProdutivo !== 'lavoura') {
        const hoje = new Date().toISOString().slice(0, 10);
        await this.serviceClient.from('movimentacoes_rebanho').insert([
          {
            tenant_id: tenantRow.id,
            propriedade_id: propRow.id,
            tipo_evento: 'compra',
            categoria_era: 'vaca',
            direcao_movimento: 1,
            quantidade_cabecas: 80,
            afeta_saldo_fisico: true,
            afeta_saldo_adapec: true,
            data_evento: hoje,
            observacoes: 'Saldo inicial Fazenda Modelo — Vacas Matriz',
          },
          {
            tenant_id: tenantRow.id,
            propriedade_id: propRow.id,
            tipo_evento: 'compra',
            categoria_era: 'boi_gordo',
            direcao_movimento: 1,
            quantidade_cabecas: 30,
            afeta_saldo_fisico: true,
            afeta_saldo_adapec: true,
            data_evento: hoje,
            observacoes: 'Saldo inicial Fazenda Modelo — Bois Gordos',
          },
          {
            tenant_id: tenantRow.id,
            propriedade_id: propRow.id,
            tipo_evento: 'nascimento',
            categoria_era: 'bezerro',
            direcao_movimento: 1,
            quantidade_cabecas: 14,
            afeta_saldo_fisico: true,
            afeta_saldo_adapec: false,
            data_evento: hoje,
            observacoes: 'Nascimentos no pasto pendentes de declaração na ADAPEC',
          },
        ]);
      }
    }

    return {
      tenantId: tenantRow.id,
      propriedade: {
        id: propRow.id,
        tenantId: propRow.tenant_id,
        nome: propRow.nome,
        municipio: propRow.municipio,
        uf: propRow.uf,
        areaTotalHa: propRow.area_total_ha !== null ? Number(propRow.area_total_ha) : null,
        perfilProdutivo: propRow.perfil_produtivo,
        modoInterface: propRow.modo_interface,
        emailInboundSlug: propRow.email_inbound_slug,
        emailInboundEndereco: `${propRow.email_inbound_slug}@${inboundDomain}`,
        modeloDemonstracao: propRow.modelo_demonstracao,
        estoqueAtivo: input.modoInterface === 'completo',
        estoqueConferenciaInicialPendente: propRow.estoque_conferencia_inicial_pendente,
      },
      contasCaixa: (contasRows ?? []).map((c) => ({
        id: c.id,
        tenantId: c.tenant_id,
        propriedadeId: c.propriedade_id,
        nome: c.nome,
        tipo: c.tipo,
        saldoInicial: Number(c.saldo_inicial),
        saldoAtualEstimado: Number(c.saldo_inicial),
      })),
      centrosOperacionaisCriados: centrosCriados,
      notasDemonstracaoPendentes: notasDemo,
    };
  }

  async listarPropriedades(
    member: TenantMemberContext,
    inboundDomain: string,
  ): Promise<PropriedadeSummaryDto[]> {
    const db = this.userClient(member);
    const { data: rows } = await db
      .from('propriedades')
      .select('*')
      .eq('tenant_id', member.tenantId)
      .is('deleted_at', null);

    return (rows ?? [])
      .filter(
        (p) =>
          member.propriedadesPermitidasIds === null ||
          member.propriedadesPermitidasIds.includes(p.id),
      )
      .map((p) => {
        const mods =
          typeof p.modulos_ativos === 'object' && p.modulos_ativos !== null
            ? (p.modulos_ativos as Record<string, unknown>)
            : {};
        return {
          id: p.id,
          tenantId: p.tenant_id,
          nome: p.nome,
          municipio: p.municipio,
          uf: p.uf,
          areaTotalHa: p.area_total_ha !== null ? Number(p.area_total_ha) : null,
          perfilProdutivo: p.perfil_produtivo,
          modoInterface: p.modo_interface,
          emailInboundSlug: p.email_inbound_slug,
          emailInboundEndereco: `${p.email_inbound_slug}@${inboundDomain}`,
          modeloDemonstracao: p.modelo_demonstracao,
          estoqueAtivo: Boolean(mods.estoque) || p.modo_interface === 'completo',
          estoqueConferenciaInicialPendente: p.estoque_conferencia_inicial_pendente,
        };
      });
  }

  async atualizarConfiguracoesPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
    input: PropriedadeUpdateConfigInput,
    inboundDomain: string,
  ): Promise<PropriedadeSummaryDto> {
    const db = this.userClient(member);
    const { data: current } = await db
      .from('propriedades')
      .select('*')
      .eq('id', propriedadeId)
      .single();
    if (!current) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, current.tenant_id, current.id);

    const currentMods =
      typeof current.modulos_ativos === 'object' && current.modulos_ativos !== null
        ? { ...(current.modulos_ativos as Record<string, unknown>) }
        : {};
    if (input.estoqueAtivo !== undefined) {
      currentMods.estoque = input.estoqueAtivo;
    }

    const { data: updated, error } = await db
      .from('propriedades')
      .update({
        ...(input.perfilProdutivo !== undefined
          ? { perfil_produtivo: input.perfilProdutivo }
          : {}),
        ...(input.modoInterface !== undefined ? { modo_interface: input.modoInterface } : {}),
        ...(input.concluirConferenciaInicialEstoque
          ? { estoque_conferencia_inicial_pendente: false }
          : {}),
        modulos_ativos: currentMods as Json,
      })
      .eq('id', propriedadeId)
      .select('*')
      .single();

    if (error || !updated) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao atualizar configurações da fazenda.');
    }

    return {
      id: updated.id,
      tenantId: updated.tenant_id,
      nome: updated.nome,
      municipio: updated.municipio,
      uf: updated.uf,
      perfilProdutivo: updated.perfil_produtivo,
      modoInterface: updated.modo_interface,
      emailInboundSlug: updated.email_inbound_slug,
      emailInboundEndereco: `${updated.email_inbound_slug}@${inboundDomain}`,
      modeloDemonstracao: updated.modelo_demonstracao,
      estoqueAtivo: Boolean(currentMods.estoque) || updated.modo_interface === 'completo',
      estoqueConferenciaInicialPendente: updated.estoque_conferencia_inicial_pendente,
    };
  }

  async listarCentrosOperacionais(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<CentroOperacionalDto[]> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);

    const { data: rows } = await db
      .from('centros_operacionais')
      .select('*')
      .eq('propriedade_id', propriedadeId)
      .is('deleted_at', null);

    return (rows ?? []).map((c) => ({
      id: c.id,
      tenantId: c.tenant_id,
      propriedadeId: c.propriedade_id,
      tipo: c.tipo,
      nome: c.nome,
      areaHa: c.area_ha,
    }));
  }

  async listarLancamentosRecentes(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<LancamentoCreatedDto[]> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);

    const { data: lRows } = await db
      .from('lancamentos_financeiros')
      .select('*')
      .eq('propriedade_id', propriedadeId)
      .is('deleted_at', null)
      .order('data_competencia', { ascending: false })
      .limit(30);

    const { data: pRows } = await db
      .from('parcelas_financeiras')
      .select('*')
      .eq('propriedade_id', propriedadeId);

    return (lRows ?? []).map((l) => ({
      id: l.id,
      propriedadeId: l.propriedade_id,
      natureza: l.natureza,
      categoriaId: l.categoria_id,
      descricao: l.descricao,
      valorTotal: Number(l.valor_total),
      compoeLcdpr: l.compoe_lcdpr,
      deduplicadoPorClientMutationId: false,
      parcelas: (pRows ?? [])
        .filter((p) => p.lancamento_id === l.id)
        .map((p) => ({
          id: p.id,
          lancamentoId: p.lancamento_id,
          propriedadeId: p.propriedade_id,
          numeroParcela: p.numero_parcela,
          totalParcelas: p.total_parcelas,
          dataVencimento: p.data_vencimento,
          dataPagamento: p.data_pagamento,
          valorParcela: Number(p.valor_parcela),
          jurosMulta: Number(p.juros_multa),
          desconto: Number(p.desconto),
          valorRetencaoImposto: Number(p.valor_retencao_imposto),
          valorPago: p.valor_pago !== null ? Number(p.valor_pago) : null,
          status: p.status,
          contaCaixaId: p.conta_caixa_id,
          contaDestinoSuprimentoId: p.conta_destino_suprimento_id,
        })),
    }));
  }

  async limparDadosDemonstracao(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<LimparDemonstracaoResultDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id, modelo_demonstracao')
      .eq('id', propriedadeId)
      .single();

    if (!prop) throw forbiddenOrNotFoundError();
    assertIsTenantOwner(member, prop.tenant_id, prop.id);
    if (!prop.modelo_demonstracao) {
      throw new AppError(
        409,
        'NOT_DEMO_PROPERTY',
        'Operação bloqueada: esta propriedade já está em modo real de produção.',
      );
    }

    const { data: rpcRes, error } = await db.rpc('rpc_limpar_dados_demonstracao', {
      p_propriedade_id: propriedadeId,
    });
    if (error || !rpcRes || typeof rpcRes !== 'object') {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao limpar dados de demonstração.');
    }

    const r = rpcRes as Record<string, unknown>;
    return {
      propriedadeId,
      modeloDemonstracaoAtivo: false,
      notasRemovidas: Number(r.notasRemovidas ?? 0),
      lancamentosRemovidos: Number(r.lancamentosRemovidos ?? 0),
      insumosRemovidos: Number(r.insumosRemovidos ?? 0),
      centrosRemovidos: Number(r.centrosRemovidos ?? 0),
    };
  }

  async ingerirEmailInbound(
    email: NormalizedInboundEmail,
  ): Promise<InboundEmailProcessResultDto> {
    const { data: existingMsg } = await this.serviceClient
      .from('inbound_emails_raw')
      .select('id')
      .eq('message_id', email.messageId)
      .limit(1);

    if (existingMsg && existingMsg.length > 0) {
      return {
        messageId: email.messageId,
        statusProcessamento: 'duplicado_message_id',
        propriedadeId: null,
        notasIngeridas: 0,
        notasDeduplicadas: 0,
      };
    }

    const { data: props } = email.emailInboundSlug
      ? await this.serviceClient
          .from('propriedades')
          .select('id, tenant_id, perfil_produtivo')
          .eq('email_inbound_slug', email.emailInboundSlug)
          .is('deleted_at', null)
          .limit(1)
      : { data: [] };

    const targetProp = props?.[0] ?? null;
    if (!targetProp) {
      await this.serviceClient.from('inbound_emails_raw').insert({
        provider: email.provider,
        message_id: email.messageId,
        remetente: email.from,
        destinatario: email.toAddress,
        assunto: email.subject,
        status_processamento: 'destinatario_desconhecido',
      });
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
      await this.serviceClient.from('inbound_emails_raw').insert({
        tenant_id: targetProp.tenant_id,
        propriedade_id: targetProp.id,
        provider: email.provider,
        message_id: email.messageId,
        remetente: email.from,
        destinatario: email.toAddress,
        assunto: email.subject,
        status_processamento: 'sem_anexo_fiscal',
      });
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
      const res = await this.ingestParsedNotaWithClient({
        db: this.serviceClient,
        tenantId: targetProp.tenant_id,
        propriedadeId: targetProp.id,
        parsed,
        canalCaptura: 'inbound_email',
      });
      if (res.deduplicada) notasDeduplicadas++;
      else notasIngeridas++;
    }

    await this.serviceClient.from('inbound_emails_raw').insert({
      tenant_id: targetProp.tenant_id,
      propriedade_id: targetProp.id,
      provider: email.provider,
      message_id: email.messageId,
      remetente: email.from,
      destinatario: email.toAddress,
      assunto: email.subject,
      status_processamento: 'processado',
    });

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
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();

    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);

    return this.ingestParsedNotaWithClient({
      db,
      tenantId: prop.tenant_id,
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
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);

    let q = db
      .from('documentos_fiscais')
      .select('*')
      .eq('propriedade_id', propriedadeId)
      .order('data_emissao', { ascending: false });

    if (statusTriagem) {
      q = q.eq('status_triagem', statusTriagem);
    }

    const { data: rows } = await q;
    return (rows ?? []).map((r) => this.mapNotaCard(r));
  }

  async confirmarNota1Toque(
    member: TenantMemberContext,
    documentoFiscalId: string,
    input: NotaConfirmar1ToqueInput,
  ): Promise<ConfirmarNota1ToqueResultDto> {
    const db = this.userClient(member);
    const { data: doc } = await db
      .from('documentos_fiscais')
      .select('id, tenant_id, propriedade_id')
      .eq('id', documentoFiscalId)
      .single();

    if (!doc) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, doc.tenant_id, doc.propriedade_id);

    const { data: rpcRes, error } = await db.rpc('rpc_confirmar_nota_1_toque', {
      p_documento_fiscal_id: documentoFiscalId,
      p_categoria_id: input.categoriaId ?? null,
      p_centro_operacional_id: input.centroOperacionalId ?? null,
      p_conta_caixa_id: input.contaCaixaId ?? null,
      p_marcar_primeira_paga: input.marcarPrimeiraParcelaPaga,
      p_data_pagamento_primeira: input.dataPagamentoPrimeiraParcela ?? null,
      p_forma_pagamento: input.formaPagamento ?? 'boleto',
      p_client_mutation_id: input.clientMutationId ?? null,
    });

    if (error || !rpcRes || typeof rpcRes !== 'object') {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha na confirmação transacional da nota.');
    }

    const r = rpcRes as Record<string, unknown>;
    return {
      jaProcessada: Boolean(r.jaProcessada),
      documentoFiscalId: String(r.documentoFiscalId ?? documentoFiscalId),
      lancamentoId: String(r.lancamentoId ?? ''),
      parcelasCriadas: Number(r.parcelasCriadas ?? 0),
      itensEstoqueSombra: Number(r.itensEstoqueSombra ?? 0),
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
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id, estoque_conferencia_inicial_pendente')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);

    const { data: rows } = await db
      .from('insumos_estoque')
      .select('*')
      .eq('propriedade_id', propriedadeId)
      .eq('ativo', true);

    return {
      propriedadeId,
      estoqueConferenciaInicialPendente: prop.estoque_conferencia_inicial_pendente,
      itens: (rows ?? []).map((r) => ({
        id: r.id,
        propriedadeId: r.propriedade_id,
        categoriaId: r.categoria_id,
        nome: r.nome,
        codigoNcmPadrao: r.codigo_ncm_padrao,
        unidadeControle: r.unidade_controle,
        saldoAtual: Number(r.saldo_atual),
        estoqueMinimo: r.estoque_minimo !== null ? Number(r.estoque_minimo) : null,
        custoMedioUnitario: Number(r.custo_medio_unitario),
      })),
    };
  }

  async criarLancamentoFinanceiro(
    member: TenantMemberContext,
    input: LancamentoFinanceiroCreateInput,
  ): Promise<LancamentoCreatedDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', input.propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);

    if (input.clientMutationId) {
      const { data: existing } = await db
        .from('lancamentos_financeiros')
        .select('*')
        .eq('client_mutation_id', input.clientMutationId)
        .limit(1);
      if (existing && existing.length > 0) {
        const row = existing[0]!;
        if (row.tenant_id !== member.tenantId) throw forbiddenOrNotFoundError();
        const { data: pRows } = await db
          .from('parcelas_financeiras')
          .select('*')
          .eq('lancamento_id', row.id);
        return {
          id: row.id,
          propriedadeId: row.propriedade_id,
          natureza: row.natureza,
          categoriaId: row.categoria_id,
          descricao: row.descricao,
          valorTotal: Number(row.valor_total),
          compoeLcdpr: row.compoe_lcdpr,
          deduplicadoPorClientMutationId: true,
          parcelas: (pRows ?? []).map((p) => ({
            id: p.id,
            lancamentoId: p.lancamento_id,
            propriedadeId: p.propriedade_id,
            numeroParcela: p.numero_parcela,
            totalParcelas: p.total_parcelas,
            dataVencimento: p.data_vencimento,
            dataPagamento: p.data_pagamento,
            valorParcela: Number(p.valor_parcela),
            jurosMulta: Number(p.juros_multa),
            desconto: Number(p.desconto),
            valorRetencaoImposto: Number(p.valor_retencao_imposto),
            valorPago: p.valor_pago !== null ? Number(p.valor_pago) : null,
            status: p.status,
            contaCaixaId: p.conta_caixa_id,
            contaDestinoSuprimentoId: p.conta_destino_suprimento_id,
          })),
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

    const { data: lancRow, error: lErr } = await db
      .from('lancamentos_financeiros')
      .insert({
        tenant_id: prop.tenant_id,
        propriedade_id: prop.id,
        natureza: input.natureza,
        origem: input.origem,
        status_aprovacao: 'confirmado',
        categoria_id: input.categoriaId,
        parceiro_id: input.parceiroId ?? null,
        centro_operacional_id: input.centroOperacionalId ?? null,
        documento_fiscal_id: input.documentoFiscalId ?? null,
        descricao: input.descricao,
        data_competencia: input.dataCompetencia,
        quantidade: input.quantidade,
        unidade: input.unidade ?? null,
        valor_unitario: input.valorUnitario ?? null,
        valor_total: input.valorTotal,
        compoe_lcdpr: compoeLcdpr,
        observacoes: input.observacoes ?? null,
        client_mutation_id: input.clientMutationId ?? null,
        criado_por: member.usuarioId,
      })
      .select('*')
      .single();

    if (lErr || !lancRow) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao registrar lançamento financeiro.');
    }

    const parcelasInsert = input.parcelas.map((p, idx) => ({
      tenant_id: prop.tenant_id,
      propriedade_id: prop.id,
      lancamento_id: lancRow.id,
      numero_parcela: p.numeroParcela ?? idx + 1,
      total_parcelas: input.parcelas.length,
      data_vencimento: p.dataVencimento,
      data_pagamento: p.status === 'pago' ? (p.dataPagamento ?? input.dataCompetencia) : null,
      valor_parcela: p.valorParcela,
      juros_multa: p.jurosMulta,
      desconto: p.desconto,
      valor_retencao_imposto: p.valorRetencaoImposto,
      detalhe_retencao_imposto: p.detalheRetencaoImposto as Json,
      valor_pago:
        p.status === 'pago'
          ? (p.valorPago ??
            calcularLiquidoParcela({
              valorParcela: p.valorParcela,
              jurosMulta: p.jurosMulta,
              desconto: p.desconto,
              valorRetencaoImposto: p.valorRetencaoImposto,
            }))
          : null,
      status: p.status,
      forma_pagamento: p.formaPagamento ?? null,
      conta_caixa_id: p.contaCaixaId ?? null,
      conta_destino_suprimento_id: p.contaDestinoSuprimentoId ?? null,
    }));

    const { data: pRows } = await db
      .from('parcelas_financeiras')
      .insert(parcelasInsert)
      .select('*');

    return {
      id: lancRow.id,
      propriedadeId: lancRow.propriedade_id,
      natureza: lancRow.natureza,
      categoriaId: lancRow.categoria_id,
      descricao: lancRow.descricao,
      valorTotal: Number(lancRow.valor_total),
      compoeLcdpr: lancRow.compoe_lcdpr,
      deduplicadoPorClientMutationId: false,
      parcelas: (pRows ?? []).map((p) => ({
        id: p.id,
        lancamentoId: p.lancamento_id,
        propriedadeId: p.propriedade_id,
        numeroParcela: p.numero_parcela,
        totalParcelas: p.total_parcelas,
        dataVencimento: p.data_vencimento,
        dataPagamento: p.data_pagamento,
        valorParcela: Number(p.valor_parcela),
        jurosMulta: Number(p.juros_multa),
        desconto: Number(p.desconto),
        valorRetencaoImposto: Number(p.valor_retencao_imposto),
        valorPago: p.valor_pago !== null ? Number(p.valor_pago) : null,
        status: p.status,
        contaCaixaId: p.conta_caixa_id,
        contaDestinoSuprimentoId: p.conta_destino_suprimento_id,
      })),
    };
  }

  async baixarParcelaFinanceira(
    member: TenantMemberContext,
    parcelaId: string,
    input: ParcelaBaixarInput,
  ): Promise<ParcelaDto> {
    const db = this.userClient(member);
    const { data: p } = await db
      .from('parcelas_financeiras')
      .select('*')
      .eq('id', parcelaId)
      .single();
    if (!p) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, p.tenant_id, p.propriedade_id);

    const liquido = calcularLiquidoParcela({
      valorParcela: Number(p.valor_parcela),
      jurosMulta: input.jurosMulta,
      desconto: input.desconto,
      valorRetencaoImposto: input.valorRetencaoImposto,
    });

    const { data: updated, error } = await db
      .from('parcelas_financeiras')
      .update({
        data_pagamento: input.dataPagamento,
        conta_caixa_id: input.contaCaixaId,
        forma_pagamento: input.formaPagamento,
        juros_multa: input.jurosMulta,
        desconto: input.desconto,
        valor_retencao_imposto: input.valorRetencaoImposto,
        detalhe_retencao_imposto: input.detalheRetencaoImposto as Json,
        valor_pago: liquido,
        status: 'pago',
      })
      .eq('id', parcelaId)
      .select('*')
      .single();

    if (error || !updated) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao liquidar parcela financeira.');
    }

    return {
      id: updated.id,
      lancamentoId: updated.lancamento_id,
      propriedadeId: updated.propriedade_id,
      numeroParcela: updated.numero_parcela,
      totalParcelas: updated.total_parcelas,
      dataVencimento: updated.data_vencimento,
      dataPagamento: updated.data_pagamento,
      valorParcela: Number(updated.valor_parcela),
      jurosMulta: Number(updated.juros_multa),
      desconto: Number(updated.desconto),
      valorRetencaoImposto: Number(updated.valor_retencao_imposto),
      valorPago: updated.valor_pago !== null ? Number(updated.valor_pago) : null,
      status: updated.status,
      contaCaixaId: updated.conta_caixa_id,
      contaDestinoSuprimentoId: updated.conta_destino_suprimento_id,
    };
  }

  async obterResumoCaixaPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<ResumoCaixaPropriedadeDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);

    const { data: viewRows } = await db
      .from('vw_resumo_caixa_mensal')
      .select('*')
      .eq('propriedade_id', propriedadeId);

    const { data: contasRows } = await db
      .from('contas_caixa')
      .select('*')
      .eq('tenant_id', prop.tenant_id);

    let receitaBruta = 0;
    let impostosRetidosFonte = 0;
    let entradasLiquidasCaixa = 0;
    let saidasAtividadeRural = 0;
    let saidasNaoDedutiveisPessoais = 0;
    let resultadoLiquidoFazenda = 0;

    for (const r of viewRows ?? []) {
      receitaBruta += Number(r.receita_bruta);
      impostosRetidosFonte += Number(r.impostos_retidos_fonte);
      entradasLiquidasCaixa += Number(r.entradas_liquidas_caixa);
      saidasAtividadeRural += Number(r.saidas_atividade_rural);
      saidasNaoDedutiveisPessoais += Number(r.saidas_nao_dedutiveis_pessoais);
      resultadoLiquidoFazenda += Number(r.resultado_liquido_fazenda);
    }

    return {
      propriedadeId,
      receitaBruta,
      impostosRetidosFonte,
      entradasLiquidasCaixa,
      saidasAtividadeRural,
      saidasNaoDedutiveisPessoais,
      resultadoLiquidoFazenda,
      contas: (contasRows ?? [])
        .filter((c) => c.propriedade_id === null || c.propriedade_id === propriedadeId)
        .map((c) => ({
          id: c.id,
          tenantId: c.tenant_id,
          propriedadeId: c.propriedade_id,
          nome: c.nome,
          tipo: c.tipo,
          saldoInicial: Number(c.saldo_inicial),
          saldoAtualEstimado: Number(c.saldo_inicial),
        })),
    };
  }

  async processarBatchMutacoesOffline(
    member: TenantMemberContext,
    mutations: OfflineMutationEnvelope[],
  ): Promise<{ processedCount: number; results: SyncMutationItemResult[] }> {
    const db = this.userClient(member);
    const results: SyncMutationItemResult[] = [];

    for (const env of mutations) {
      try {
        const { data: existingLog } = await db
          .from('mutacoes_offline_log')
          .select('client_mutation_id, tenant_id, entidade_id')
          .eq('client_mutation_id', env.clientMutationId)
          .limit(1);

        if (existingLog && existingLog.length > 0) {
          if (existingLog[0]!.tenant_id !== member.tenantId) {
            throw forbiddenOrNotFoundError();
          }
          results.push({
            clientMutationId: env.clientMutationId,
            status: 'duplicate_ignored',
            entidadeId: existingLog[0]!.entidade_id ?? undefined,
          });
          continue;
        }

        let entidadeId: string | undefined;
        if (env.operacao === 'lancamento.criar') {
          const parsed = LancamentoFinanceiroCreateSchema.parse({
            ...env.payload,
            propriedadeId: env.propriedadeId,
            clientMutationId: env.clientMutationId,
          });
          const created = await this.criarLancamentoFinanceiro(member, parsed);
          entidadeId = created.id;
        } else if (env.operacao === 'parcela.baixar') {
          const parcelaId = String(env.payload.parcelaId ?? '');
          const parsed = ParcelaBaixarSchema.parse({
            ...env.payload,
            clientMutationId: env.clientMutationId,
          });
          const updated = await this.baixarParcelaFinanceira(member, parcelaId, parsed);
          entidadeId = updated.id;
        } else if (env.operacao === 'nota.confirmar_1_toque') {
          const docId = String(env.payload.documentoFiscalId ?? '');
          const parsed = NotaConfirmar1ToqueSchema.parse({
            ...env.payload,
            clientMutationId: env.clientMutationId,
          });
          const confirmed = await this.confirmarNota1Toque(member, docId, parsed);
          entidadeId = confirmed.lancamentoId;
        } else if (env.operacao === 'rebanho.movimentar') {
          const parsed = MovimentacaoRebanhoCreateSchema.parse({
            ...env.payload,
            propriedadeId: env.propriedadeId,
            clientMutationId: env.clientMutationId,
          });
          const mov = await this.registrarMovimentacaoRebanho(member, parsed);
          entidadeId = mov.id;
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
          entidadeId = consumed.movimentacaoId;
        } else if (env.operacao === 'captura.multimodal') {
          const parsed = CapturaMultimodalSchema.parse({
            ...env.payload,
            clientMutationId: env.clientMutationId,
          });
          const cap = await this.capturarCardMultimodal(member, env.propriedadeId, parsed);
          entidadeId = cap.nota.id;
        } else {
          results.push({
            clientMutationId: env.clientMutationId,
            status: 'error',
            errorCode: 'UNSUPPORTED_OFFLINE_OP',
            errorMessage: `Operação ${env.operacao} ainda não habilitada.`,
          });
          continue;
        }

        await db.from('mutacoes_offline_log').insert({
          client_mutation_id: env.clientMutationId,
          tenant_id: member.tenantId,
          propriedade_id: env.propriedadeId,
          usuario_id: member.usuarioId,
          operacao: env.operacao,
          entidade_id: entidadeId ?? null,
          resposta_snapshot: { ok: true },
        });

        results.push({
          clientMutationId: env.clientMutationId,
          status: 'applied',
          entidadeId,
        });
      } catch (err) {
        results.push({
          clientMutationId: env.clientMutationId,
          status: 'error',
          errorCode: err instanceof AppError ? err.code : 'VALIDATION_ERROR',
          errorMessage: err instanceof AppError ? err.message : 'Payload inválido.',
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
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);

    const { data: rows } = await db
      .from('movimentacoes_rebanho')
      .select('*')
      .eq('propriedade_id', propriedadeId)
      .order('data_evento', { ascending: true })
      .order('created_at', { ascending: true });

    const mapped = (rows ?? []).map((r) => ({
      id: r.id,
      propriedadeId: r.propriedade_id,
      tipoEvento: r.tipo_evento,
      categoriaEra: r.categoria_era,
      direcaoMovimento: r.direcao_movimento,
      quantidadeCabecas: Number(r.quantidade_cabecas),
      afetaSaldoFisico: r.afeta_saldo_fisico,
      afetaSaldoAdapec: r.afeta_saldo_adapec,
      dataEvento: r.data_evento,
      observacoes: r.observacoes,
    }));

    const agregado = agregarEspelhoPorEra(mapped);
    return {
      propriedadeId,
      ...agregado,
      ultimosEventos: mapped.slice(-15).reverse(),
    };
  }

  async registrarMovimentacaoRebanho(
    member: TenantMemberContext,
    input: MovimentacaoRebanhoCreateInput,
  ): Promise<MovimentacaoRebanhoDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', input.propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);

    if (input.clientMutationId) {
      const { data: existing } = await db
        .from('movimentacoes_rebanho')
        .select('*')
        .eq('client_mutation_id', input.clientMutationId)
        .limit(1);
      if (existing && existing.length > 0) {
        const row = existing[0]!;
        if (row.tenant_id !== member.tenantId) throw forbiddenOrNotFoundError();
        return {
          id: row.id,
          propriedadeId: row.propriedade_id,
          tipoEvento: row.tipo_evento,
          categoriaEra: row.categoria_era,
          direcaoMovimento: row.direcao_movimento,
          quantidadeCabecas: Number(row.quantidade_cabecas),
          afetaSaldoFisico: row.afeta_saldo_fisico,
          afetaSaldoAdapec: row.afeta_saldo_adapec,
          dataEvento: row.data_evento,
          observacoes: row.observacoes,
        };
      }
    }

    const { data: inserted, error } = await db
      .from('movimentacoes_rebanho')
      .insert({
        tenant_id: prop.tenant_id,
        propriedade_id: prop.id,
        centro_operacional_id: input.centroOperacionalId ?? null,
        tipo_evento: input.tipoEvento,
        categoria_era: input.categoriaEra,
        direcao_movimento: input.direcaoMovimento,
        quantidade_cabecas: input.quantidadeCabecas,
        peso_medio_kg: input.pesoMedioKg ?? null,
        afeta_saldo_fisico: input.afetaSaldoFisico,
        afeta_saldo_adapec: input.afetaSaldoAdapec,
        numero_gta: input.numeroGta ?? null,
        data_evento: input.dataEvento,
        observacoes: input.observacoes ?? null,
        client_mutation_id: input.clientMutationId ?? null,
        criado_por: member.usuarioId,
      })
      .select('*')
      .single();

    if (error || !inserted) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao registrar movimentação de rebanho.');
    }

    return {
      id: inserted.id,
      propriedadeId: inserted.propriedade_id,
      tipoEvento: inserted.tipo_evento,
      categoriaEra: inserted.categoria_era,
      direcaoMovimento: inserted.direcao_movimento,
      quantidadeCabecas: Number(inserted.quantidade_cabecas),
      afetaSaldoFisico: inserted.afeta_saldo_fisico,
      afetaSaldoAdapec: inserted.afeta_saldo_adapec,
      dataEvento: inserted.data_evento,
      observacoes: inserted.observacoes,
    };
  }

  async sincronizarFichaAdapec(
    member: TenantMemberContext,
    propriedadeId: string,
    input: SincronizarAdapecInput,
  ): Promise<EspelhoRebanhoPropriedadeDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);

    const espelhoAtual = await this.obterEspelhoRebanho(member, propriedadeId);
    const dataDecl = input.dataDeclaracao ?? new Date().toISOString().slice(0, 10);

    const ajustes = espelhoAtual.categorias
      .filter(
        (item) =>
          (!input.categoriaEra || item.categoriaEra === input.categoriaEra) &&
          item.divergenciaCabecas !== 0,
      )
      .map((item) => ({
        tenant_id: prop.tenant_id,
        propriedade_id: prop.id,
        tipo_evento: 'declaracao_adapec' as const,
        categoria_era: item.categoriaEra,
        direcao_movimento: (item.divergenciaCabecas > 0 ? 1 : -1) as 1 | -1,
        quantidade_cabecas: Math.abs(item.divergenciaCabecas),
        afeta_saldo_fisico: false,
        afeta_saldo_adapec: true,
        data_evento: dataDecl,
        observacoes: input.numeroProtocoloAdapec
          ? `Declaração Ficha ADAPEC (${input.numeroProtocoloAdapec})`
          : 'Atualização de Ficha Fiscal ADAPEC/SEFAZ',
        criado_por: member.usuarioId,
      }));

    if (ajustes.length > 0) {
      await db.from('movimentacoes_rebanho').insert(ajustes);
    }

    return this.obterEspelhoRebanho(member, propriedadeId);
  }

  async emitirNfpeRapida(
    member: TenantMemberContext,
    propriedadeId: string,
    input: EmitirNfpeRapidaInput,
  ): Promise<EmitirNfpeRapidaResultDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id, nome, uf')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);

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

    const { data: ultimasNotas } = await db
      .from('documentos_fiscais')
      .select('numero_nota')
      .eq('propriedade_id', propriedadeId)
      .eq('direcao', 'saida')
      .order('numero_nota', { ascending: false })
      .limit(1);

    const numeroNota = (ultimasNotas?.[0]?.numero_nota ?? 100) + 1;
    const serie = 1;
    const seedId = randomUUID();
    const chaveAcesso = gerarChaveNfpe44Digitos({
      uf: prop.uf,
      dataEmissao,
      numeroNota,
      serie,
      seedId,
    });
    const protocoloAutorizacao = `11726${String(numeroNota).padStart(10, '0')}`;

    const { data: docInserido, error: docErr } = await db
      .from('documentos_fiscais')
      .insert({
        tenant_id: prop.tenant_id,
        propriedade_id: prop.id,
        direcao: 'saida',
        modelo: '55',
        chave_acesso: chaveAcesso,
        canal_captura: 'emissao_olho',
        numero_nota: numeroNota,
        serie,
        data_emissao: dataEmissao,
        natureza_operacao: draft.naturezaOperacao,
        cfop_principal: draft.cfop,
        emitente_nome: prop.nome,
        emitente_uf: prop.uf,
        destinatario_documento: input.destinatarioDocumento,
        destinatario_nome: input.destinatarioNome,
        destinatario_uf: input.destinatarioUf,
        valor_produtos: draft.valorBruto,
        valor_funrural_retido: draft.valorFunruralRetido,
        valor_total: draft.valorBruto,
        status_sefaz: 'autorizada',
        status_triagem: 'processada',
        protocolo_autorizacao: protocoloAutorizacao,
        resumo_amigavel_ia: {
          tituloCurto: `NFP-e #${numeroNota} — ${draft.naturezaOperacao}`,
          textoExplicativo: `${input.quantidade} ${draft.unidadeComercial} para ${input.destinatarioNome}`,
        },
      })
      .select('id')
      .single();

    if (docErr || !docInserido) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao registrar NFP-e de saída.');
    }

    let contaBancoPadraoId = input.contaCaixaId ?? null;
    if (!contaBancoPadraoId) {
      const { data: contasRows } = await db
        .from('contas_caixa')
        .select('id')
        .eq('tenant_id', prop.tenant_id)
        .eq('tipo', 'banco')
        .limit(1);
      contaBancoPadraoId = contasRows?.[0]?.id ?? null;
    }

    let lancamentoFinanceiroId: string | null = null;
    if (draft.geraReceitaFinanceira) {
      const lanc = await this.criarLancamentoFinanceiro(member, {
        propriedadeId,
        natureza: 'receita',
        origem: 'nfpe_emitida',
        categoriaId: draft.categoriaFinanceiraId,
        centroOperacionalId: input.centroOperacionalId ?? null,
        documentoFiscalId: docInserido.id,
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
      await db.from('movimentacoes_rebanho').insert({
        tenant_id: prop.tenant_id,
        propriedade_id: prop.id,
        centro_operacional_id: input.centroOperacionalId ?? null,
        tipo_evento: 'venda',
        categoria_era: input.categoriaEraRebanho,
        direcao_movimento: -1,
        quantidade_cabecas: draft.baixaRebanhoCabecas,
        afeta_saldo_fisico: true,
        afeta_saldo_adapec: true,
        numero_gta: input.numeroGta ?? null,
        documento_fiscal_id: docInserido.id,
        lancamento_financeiro_id: lancamentoFinanceiroId,
        data_evento: dataEmissao,
        observacoes: `Baixa automática por NFP-e #${numeroNota} (${input.destinatarioNome})`,
        criado_por: member.usuarioId,
      });
    }

    return {
      documentoFiscalId: docInserido.id,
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
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('*')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);

    const { data: contasRows } = await db
      .from('contas_caixa')
      .select('*')
      .eq('tenant_id', prop.tenant_id)
      .eq('tipo', 'banco');

    const contasDoImovel = (contasRows ?? []).filter(
      (c) => c.propriedade_id === null || c.propriedade_id === propriedadeId,
    );

    const mapaCodigoConta = new Map<string, string>();
    const contasBancarias = contasDoImovel.map((c, idx) => {
      const cod = String(idx + 1).padStart(3, '0');
      mapaCodigoConta.set(c.id, cod);
      return {
        codigoConta: cod,
        codigoBancoFebraban: c.codigo_banco_febraban ?? '001',
        agencia: c.agencia ?? '0001',
        contaNumero: c.conta_numero ?? String(10000 + idx),
        nome: c.nome,
      };
    });

    const { data: lRows } = await db
      .from('lancamentos_financeiros')
      .select('*')
      .eq('propriedade_id', propriedadeId)
      .is('deleted_at', null);

    const { data: pRows } = await db
      .from('parcelas_financeiras')
      .select('*')
      .eq('propriedade_id', propriedadeId);

    const lancMap = new Map((lRows ?? []).map((l) => [l.id, l]));
    const movimentosCaixa = (pRows ?? []).flatMap((p) => {
      const lanc = lancMap.get(p.lancamento_id);
      if (!lanc) return [];
      const dataEfetiva = p.data_pagamento ?? p.data_vencimento;
      const codConta = (p.conta_caixa_id && mapaCodigoConta.get(p.conta_caixa_id)) ?? '001';
      return [
        {
          dataPagamento: dataEfetiva,
          codigoImovel: '001',
          codigoConta: codConta,
          numeroDocumento: p.id.slice(0, 8).toUpperCase(),
          tipoDocumento: (lanc.documento_fiscal_id ? '1' : '3') as '1' | '3',
          historico: lanc.descricao,
          cpfCnpjParticipante: query.cpfCnpjTitular ?? '12345678909',
          natureza: lanc.natureza,
          valorEfetivoReais: Number(p.valor_pago ?? p.valor_parcela),
          compoeLcdpr: lanc.compoe_lcdpr,
          statusParcela: p.status,
        },
      ];
    });

    const rawParts = Array.isArray(prop.participantes_exploracao)
      ? prop.participantes_exploracao
      : [];
    const participantesExploracao: ParticipanteExploracaoInput[] = rawParts.flatMap((raw) => {
      if (typeof raw !== 'object' || raw === null) return [];
      const r = raw as Record<string, unknown>;
      if (
        typeof r.cpf_cnpj !== 'string' ||
        typeof r.nome_razao_social !== 'string' ||
        typeof r.tipo_vinculo !== 'string' ||
        typeof r.percentual !== 'number'
      ) {
        return [];
      }
      return [
        {
          cpfCnpj: r.cpf_cnpj,
          nomeRazaoSocial: r.nome_razao_social,
          tipoVinculo: r.tipo_vinculo as ParticipanteExploracaoInput['tipoVinculo'],
          percentual: r.percentual,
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
        cibNirf: prop.cib_nirf ?? '00000001',
        inscricaoEstadual: 'ISENTO',
        tipoExploracao: prop.tipo_exploracao,
        participacaoTitularPct: Number(prop.participacao_titular_pct),
        participantesExploracao,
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
    await this.serviceClient.from('perfis_usuarios').upsert({
      id: principal.usuarioId,
      nome_completo:
        principal.nomeCompleto ?? principal.email?.split('@')[0] ?? 'Produtor Rural',
      telefone_whatsapp: cleanDigits,
    });
    return {
      usuarioId: principal.usuarioId,
      telefoneWhatsapp: cleanDigits,
    };
  }

  private async ingestMultimodalWithClient(params: {
    db: OlhoSupabaseClient;
    tenantId: string;
    propriedadeId: string;
    perfilProdutivo: PropriedadeSummaryDto['perfilProdutivo'];
    input: CapturaMultimodalInput;
    canalCaptura: CanalCapturaFiscal;
  }): Promise<CapturaMultimodalResultDto> {
    const { data: centrosRows } = await params.db
      .from('centros_operacionais')
      .select('id, nome, tipo')
      .eq('propriedade_id', params.propriedadeId)
      .is('deleted_at', null);

    const extractor = createFieldMultimodalExtractor();
    const extracao = await extractor.extractFromFieldInput({
      modalidade: params.input.modalidade,
      textoTranscritoOuOcr: params.input.textoTranscritoOuOcr,
      imagemBase64: params.input.imagemBase64,
      mimeType: params.input.mimeType,
      perfilFazenda: params.perfilProdutivo,
      centrosDisponiveis: (centrosRows ?? []).map((c) => ({
        id: c.id,
        nome: c.nome,
        tipo: c.tipo,
      })),
    });

    const dataRef = params.input.dataReferencia ?? new Date().toISOString().slice(0, 10);
    const resumoJson: Json = {
      tituloCurto: extracao.tituloCurto,
      textoExplicativo: extracao.textoExplicativo,
      categoriaPrincipalSugeridaId: extracao.categoriaId,
      categoriaPrincipalNome: extracao.categoriaNome,
      quantidadeParcelas: 1,
      primeiroVencimento: dataRef,
      centroOperacionalSugeridoId: extracao.centroOperacionalSugeridoId,
      motorExtracao: extracao.motorExtracao,
      duplicatas: [
        {
          numeroParcela: 1,
          identificadorDuplicata: '001',
          dataVencimento: dataRef,
          valorParcela: extracao.valorTotal,
        },
      ],
    };

    const { data: docInserido, error: docErr } = await params.db
      .from('documentos_fiscais')
      .insert({
        tenant_id: params.tenantId,
        propriedade_id: params.propriedadeId,
        direcao: extracao.natureza === 'receita' ? 'saida' : 'entrada',
        modelo: '55',
        canal_captura: params.canalCaptura,
        data_emissao: dataRef,
        natureza_operacao: extracao.descricao.slice(0, 80),
        emitente_nome: extracao.fornecedorOuParceiro,
        valor_produtos: extracao.valorTotal,
        valor_total: extracao.valorTotal,
        status_sefaz: 'em_processamento',
        status_triagem: 'aguardando_confirmacao',
        resumo_amigavel_ia: resumoJson,
      })
      .select('*')
      .single();

    if (docErr || !docInserido) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao gravar Card Multimodal de 1 Toque.');
    }

    await params.db.from('documento_fiscal_itens').insert({
      tenant_id: params.tenantId,
      documento_fiscal_id: docInserido.id,
      numero_item: 1,
      descricao_original: extracao.itemNomeEstoque,
      unidade_comercial: extracao.unidade.toUpperCase(),
      quantidade_comercial: extracao.quantidade,
      valor_unitario: extracao.valorUnitario,
      valor_total: extracao.valorTotal,
      categoria_sugerida_id: extracao.categoriaId,
      centro_operacional_sugerido_id: extracao.centroOperacionalSugeridoId,
      gera_entrada_estoque: extracao.geraEntradaEstoque,
    });

    return {
      nota: this.mapNotaCard(docInserido),
      extracao,
    };
  }

  async capturarCardMultimodal(
    member: TenantMemberContext,
    propriedadeId: string,
    input: CapturaMultimodalInput,
  ): Promise<CapturaMultimodalResultDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id, perfil_produtivo')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);

    return this.ingestMultimodalWithClient({
      db,
      tenantId: prop.tenant_id,
      propriedadeId: prop.id,
      perfilProdutivo: prop.perfil_produtivo,
      input,
      canalCaptura: input.modalidade === 'whatsapp_texto' ? 'whatsapp' : 'upload_manual',
    });
  }

  async processarWebhookWhatsappBot(
    input: WhatsappWebhookPayloadInput,
  ): Promise<WhatsappWebhookProcessResultDto> {
    const { data: dupRows } = await this.serviceClient
      .from('inbound_emails_raw')
      .select('id')
      .eq('provider', 'whatsapp_bot')
      .eq('message_id', input.messageId)
      .limit(1);

    if (dupRows && dupRows.length > 0) {
      return {
        messageId: input.messageId,
        statusProcessamento: 'duplicado_message_id',
        propriedadeId: null,
        nota: null,
      };
    }

    const cleanDigits = input.telefoneRemetente.replace(/\D/g, '');
    const variacoes = [
      cleanDigits,
      cleanDigits.startsWith('55') ? cleanDigits.slice(2) : `55${cleanDigits}`,
    ];

    const { data: perfis } = await this.serviceClient
      .from('perfis_usuarios')
      .select('id')
      .in('telefone_whatsapp', variacoes)
      .limit(1);

    const usuarioId = perfis?.[0]?.id;
    if (!usuarioId) {
      return {
        messageId: input.messageId,
        statusProcessamento: 'remetente_nao_vinculado',
        propriedadeId: null,
        nota: null,
      };
    }

    const { data: membros } = await this.serviceClient
      .from('membros_tenant')
      .select('*')
      .eq('usuario_id', usuarioId)
      .eq('ativo', true);

    const writable = (membros ?? []).find((m) => m.papel !== 'contador');
    if (!writable) {
      return {
        messageId: input.messageId,
        statusProcessamento: 'remetente_nao_vinculado',
        propriedadeId: null,
        nota: null,
      };
    }

    const { data: props } = await this.serviceClient
      .from('propriedades')
      .select('id, tenant_id, perfil_produtivo')
      .eq('tenant_id', writable.tenant_id)
      .is('deleted_at', null);

    const permitidas = (props ?? []).filter(
      (p) => writable.propriedades_ids === null || writable.propriedades_ids.includes(p.id),
    );
    const targetProp = input.propriedadeIdOpcional
      ? permitidas.find((p) => p.id === input.propriedadeIdOpcional)
      : permitidas[0];

    if (!targetProp) {
      return {
        messageId: input.messageId,
        statusProcessamento: 'remetente_nao_vinculado',
        propriedadeId: null,
        nota: null,
      };
    }

    await this.serviceClient.from('inbound_emails_raw').insert({
      tenant_id: targetProp.tenant_id,
      propriedade_id: targetProp.id,
      provider: 'whatsapp_bot',
      message_id: input.messageId,
      remetente: cleanDigits,
      destinatario: 'bot@whatsapp.olho.agro',
      assunto: input.tipoMidia,
      status_processamento: 'processado',
    });

    const modalidade =
      input.tipoMidia === 'foto_recibo'
        ? ('foto_recibo' as const)
        : input.tipoMidia === 'audio_transcrito'
          ? ('audio_transcricao' as const)
          : ('whatsapp_texto' as const);

    const created = await this.ingestMultimodalWithClient({
      db: this.serviceClient,
      tenantId: targetProp.tenant_id,
      propriedadeId: targetProp.id,
      perfilProdutivo: targetProp.perfil_produtivo,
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
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id, area_total_ha')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);

    const [espelho, centros, { data: lRows }, estoque] = await Promise.all([
      this.obterEspelhoRebanho(member, propriedadeId),
      this.listarCentrosOperacionais(member, propriedadeId),
      db
        .from('lancamentos_financeiros')
        .select('categoria_id, centro_operacional_id, valor_total, compoe_lcdpr, natureza')
        .eq('propriedade_id', propriedadeId)
        .eq('natureza', 'despesa')
        .is('deleted_at', null),
      this.listarEstoquePropriedade(member, propriedadeId),
    ]);

    return calcularPainelCustosOperacionais({
      propriedadeId,
      areaTotalHa: prop.area_total_ha !== null ? Number(prop.area_total_ha) : null,
      cabecasAtivasPasto: espelho.totalPastoReal,
      centros,
      lancamentosDespesa: (lRows ?? []).map((l) => ({
        categoriaId: l.categoria_id,
        centroOperacionalId: l.centro_operacional_id,
        valorTotal: Number(l.valor_total),
        compoeLcdpr: l.compoe_lcdpr,
      })),
      insumos: estoque.itens,
    });
  }

  async consumirInsumoEstoqueCampo(
    member: TenantMemberContext,
    propriedadeId: string,
    input: ConsumoEstoqueCampoInput,
  ): Promise<ConsumoEstoqueResultDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);

    const { data: insumoRow } = await db
      .from('insumos_estoque')
      .select('*')
      .eq('id', input.insumoId)
      .eq('propriedade_id', propriedadeId)
      .single();
    if (!insumoRow || insumoRow.tenant_id !== prop.tenant_id) {
      throw forbiddenOrNotFoundError();
    }

    const estoqueMinimo = resolveEstoqueMinimoEfetivo(
      insumoRow.unidade_controle,
      insumoRow.estoque_minimo !== null ? Number(insumoRow.estoque_minimo) : null,
    );

    if (input.clientMutationId) {
      const { data: existingMov } = await db
        .from('movimentacoes_estoque')
        .select('*')
        .eq('client_mutation_id', input.clientMutationId)
        .limit(1);
      if (existingMov && existingMov.length > 0) {
        const mov = existingMov[0]!;
        if (mov.tenant_id !== prop.tenant_id) throw forbiddenOrNotFoundError();
        const saldoAtualExist = Number(insumoRow.saldo_atual);
        return {
          movimentacaoId: mov.id,
          insumoId: insumoRow.id,
          nomeInsumo: insumoRow.nome,
          unidadeControle: insumoRow.unidade_controle,
          quantidadeConsumida: Math.abs(Number(mov.quantidade)),
          saldoAnterior: saldoAtualExist + Math.abs(Number(mov.quantidade)),
          saldoAtual: saldoAtualExist,
          estoqueMinimo,
          abaixoDoMinimo: saldoAtualExist <= estoqueMinimo,
          deduplicadoPorClientMutationId: true,
        };
      }
    }

    const saldoAnterior = Number(insumoRow.saldo_atual);
    const saldoAtual = Math.max(0, Math.round((saldoAnterior - input.quantidade) * 100) / 100);
    const dataMov = input.dataMovimentacao ?? new Date().toISOString().slice(0, 10);

    const { data: movInserted, error: movErr } = await db
      .from('movimentacoes_estoque')
      .insert({
        tenant_id: prop.tenant_id,
        propriedade_id: propriedadeId,
        insumo_id: insumoRow.id,
        tipo: 'consumo_operacional',
        quantidade: -Math.abs(input.quantidade),
        custo_unitario: Number(insumoRow.custo_medio_unitario),
        centro_operacional_id: input.centroOperacionalId ?? null,
        data_movimentacao: dataMov,
        observacoes: input.observacoes ?? null,
        client_mutation_id: input.clientMutationId ?? null,
        criado_por: member.usuarioId,
      })
      .select('id')
      .single();

    if (movErr || !movInserted) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao registrar baixa de galpão.');
    }

    await db
      .from('insumos_estoque')
      .update({ saldo_atual: saldoAtual })
      .eq('id', insumoRow.id);

    return {
      movimentacaoId: movInserted.id,
      insumoId: insumoRow.id,
      nomeInsumo: insumoRow.nome,
      unidadeControle: insumoRow.unidade_controle,
      quantidadeConsumida: input.quantidade,
      saldoAnterior,
      saldoAtual,
      estoqueMinimo,
      abaixoDoMinimo: saldoAtual <= estoqueMinimo,
      deduplicadoPorClientMutationId: false,
    };
  }

  async salvarCertificadoDigitalA1(
    member: TenantMemberContext,
    propriedadeId: string,
    input: UploadCertificadoA1Input,
    vaultMasterKeyHex: string,
  ): Promise<StatusFiscalPropriedadeDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id, nome, uf')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);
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
        err instanceof Error ? err.message : 'Arquivo .pfx inválido.',
      );
    }

    const senhaCifrada = encryptSecretVault(input.senhaCertificado, vaultMasterKeyHex);
    const docLimpo = input.documentoTitular.replace(/\D/g, '');
    const nomeRazao = (input.nomeRazaoSocial ?? prop.nome).trim();
    const ambiente: AmbienteSefaz = input.ambienteSefaz ?? 'homologacao';
    const gateway = resolveFiscalGatewayAdapter();

    const { data: inscExisting } = await db
      .from('inscricoes_fiscais')
      .select('*')
      .eq('propriedade_id', propriedadeId)
      .limit(1);

    let inscricaoId = inscExisting?.[0]?.id;
    if (!inscricaoId) {
      const { data: inscCreated, error: inscErr } = await db
        .from('inscricoes_fiscais')
        .insert({
          tenant_id: prop.tenant_id,
          propriedade_id: propriedadeId,
          tipo_documento: docLimpo.length > 11 ? 'CNPJ' : 'CPF',
          documento: docLimpo,
          inscricao_estadual: input.inscricaoEstadual ?? null,
          nome_razao_social: nomeRazao,
          uf: prop.uf,
          ambiente_sefaz: ambiente,
          gateway_provider: gateway.adapter.providerName,
          principal: true,
        })
        .select('id')
        .single();
      if (inscErr || !inscCreated) {
        throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao registrar inscrição fiscal.');
      }
      inscricaoId = inscCreated.id;
    }

    const syncOut = await gateway.adapter.sincronizarProdutorCertificado({
      tenantId: prop.tenant_id,
      inscricaoFiscalId: inscricaoId,
      tipoDocumento: docLimpo.length > 11 ? 'CNPJ' : 'CPF',
      documento: docLimpo,
      inscricaoEstadual: input.inscricaoEstadual ?? 'ISENTO',
      nomeRazaoSocial: nomeRazao,
      uf: prop.uf,
      ambiente,
      certificadoPfxBase64: input.certificadoPfxBase64,
      senhaCertificado: input.senhaCertificado,
    });

    await db
      .from('inscricoes_fiscais')
      .update({
        documento: docLimpo,
        inscricao_estadual: input.inscricaoEstadual ?? null,
        nome_razao_social: nomeRazao,
        ambiente_sefaz: ambiente,
        gateway_provider: gateway.adapter.providerName,
        gateway_external_id: syncOut.gatewayExternalId,
      })
      .eq('id', inscricaoId);

    await this.serviceClient.from('certificados_digitais').insert({
      tenant_id: prop.tenant_id,
      inscricao_fiscal_id: inscricaoId,
      documento_titular: docLimpo,
      arquivo_storage_path: `vault://${prop.tenant_id}/${propriedadeId}/${inspecao.serialNumberHex}.pfx`,
      senha_cifrada: senhaCifrada,
      emitido_para_cn: inspecao.emitidoParaCn,
      serial_number_hex: inspecao.serialNumberHex,
      valido_de: inspecao.validoDe,
      valido_ate: inspecao.validoAte,
      status: inspecao.status,
    });

    const { data: connExisting } = await db
      .from('conectores_ingestao')
      .select('id')
      .eq('propriedade_id', propriedadeId)
      .eq('canal', 'sefaz_dfe')
      .limit(1);

    if (!connExisting || connExisting.length === 0) {
      await db.from('conectores_ingestao').insert({
        tenant_id: prop.tenant_id,
        propriedade_id: propriedadeId,
        inscricao_fiscal_id: inscricaoId,
        canal: 'sefaz_dfe',
        ultimo_nsu: '000000000000000',
        status: 'ativo',
      });
    }

    return this.obterStatusFiscalPropriedade(member, propriedadeId);
  }

  async obterStatusFiscalPropriedade(
    member: TenantMemberContext,
    propriedadeId: string,
  ): Promise<StatusFiscalPropriedadeDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id, nome')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);

    const gateway = resolveFiscalGatewayAdapter();
    const { data: inscRows } = await db
      .from('inscricoes_fiscais')
      .select('*')
      .eq('propriedade_id', propriedadeId)
      .order('created_at', { ascending: false })
      .limit(1);
    const insc = inscRows?.[0] ?? null;

    let certPublico: CertificadoFiscalPublicoDto | null = null;
    if (insc) {
      const { data: certRows } = await this.serviceClient
        .from('certificados_digitais')
        .select(
          'id, documento_titular, emitido_para_cn, serial_number_hex, valido_de, valido_ate, status',
        )
        .eq('tenant_id', prop.tenant_id)
        .eq('inscricao_fiscal_id', insc.id)
        .order('created_at', { ascending: false })
        .limit(1);
      const c = certRows?.[0];
      if (c) {
        certPublico = {
          id: c.id,
          documentoTitular: c.documento_titular,
          inscricaoEstadual: insc.inscricao_estadual,
          nomeRazaoSocial: insc.nome_razao_social,
          ambienteSefaz: insc.ambiente_sefaz,
          emitidoParaCn: c.emitido_para_cn ?? `${insc.nome_razao_social}:${c.documento_titular}`,
          serialNumberHex: c.serial_number_hex ?? 'N/A',
          validoDe: c.valido_de ?? new Date().toISOString(),
          validoAte: c.valido_ate,
          status: c.status,
          criptografiaCofre: 'AES-256-GCM',
        };
      }
    }

    const { data: connRows } = await db
      .from('conectores_ingestao')
      .select('*')
      .eq('propriedade_id', propriedadeId)
      .eq('canal', 'sefaz_dfe')
      .limit(1);
    const conn = connRows?.[0];

    return {
      propriedadeId,
      certificado: certPublico,
      gatewayAtivo: gateway.adapter.providerName,
      provedorPrimarioPreferido: gateway.provedorPrimarioPreferido,
      fallbackLocalAtivo: gateway.fallbackAtivo,
      conectorSefazDfe: {
        status: conn?.status ?? 'pausado',
        ultimoNsu: conn?.ultimo_nsu ?? '000000000000000',
        maxNsu: conn?.max_nsu ?? null,
        proximaConsultaPermitidaEm: conn?.proxima_consulta_permitida_em ?? null,
        ultimaExecucaoEm: conn?.ultima_execucao_em ?? null,
      },
    };
  }

  async sincronizarSefazDfeAgora(
    member: TenantMemberContext,
    propriedadeId: string,
    input: SincronizarSefazDfeInput,
  ): Promise<SincronizarSefazDfeResultDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id, uf, perfil_produtivo')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);

    const statusAtual = await this.obterStatusFiscalPropriedade(member, propriedadeId);
    if (!statusAtual.certificado || statusAtual.certificado.status !== 'ativo') {
      throw new AppError(
        400,
        'CERTIFICADO_INVALIDO',
        'Cadastre primeiro um Certificado Digital A1 (.pfx) válido para buscar notas na SEFAZ.',
      );
    }

    const prox = statusAtual.conectorSefazDfe.proximaConsultaPermitidaEm;
    if (prox && Date.now() < new Date(prox).getTime()) {
      throw new AppError(
        429,
        'SEFAZ_DFE_COOLDOWN_656',
        `Proteção SEFAZ ativa (cStat 656): aguarde a janela mínima de 60 minutos antes da próxima busca.`,
      );
    }

    const gateway = resolveFiscalGatewayAdapter();
    const dfeOut = input.simularCstat656
      ? {
          cStat: '656',
          xMotivo: 'Rejeição: Consumo Indevido (aguardar 60 minutos)',
          ultimoNsu: statusAtual.conectorSefazDfe.ultimoNsu,
          maxNsu: statusAtual.conectorSefazDfe.maxNsu ?? statusAtual.conectorSefazDfe.ultimoNsu,
          documentos: [],
        }
      : await gateway.adapter.consultarDistribuicaoDfe({
          ambiente: statusAtual.certificado.ambienteSefaz,
          documentoInteressado: statusAtual.certificado.documentoTitular,
          ufAutor: prop.uf,
          ultimoNsu: statusAtual.conectorSefazDfe.ultimoNsu,
        });

    let notasNovasIngeridas = 0;
    let notasDeduplicadas = 0;
    for (const doc of dfeOut.documentos) {
      if (!doc.xmlConteudo) continue;
      const parsed = parseNfeXml(doc.xmlConteudo, { perfilFazenda: prop.perfil_produtivo });
      const res = await this.ingestParsedNotaWithClient({
        db,
        tenantId: prop.tenant_id,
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

    await db
      .from('conectores_ingestao')
      .update({
        ultimo_nsu: dfeOut.ultimoNsu,
        max_nsu: dfeOut.maxNsu,
        proxima_consulta_permitida_em: janela.proximaConsultaPermitidaEm,
        status: janela.statusConectorSugerido,
        ultima_execucao_em: new Date().toISOString(),
      })
      .eq('propriedade_id', propriedadeId)
      .eq('canal', 'sefaz_dfe');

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

  private async assertContaCaixaBelongsToProperty(
    db: OlhoSupabaseClient,
    tenantId: string,
    propriedadeId: string,
    contaCaixaId: string,
  ): Promise<void> {
    const { data: conta } = await db
      .from('contas_caixa')
      .select('id, tenant_id, propriedade_id')
      .eq('id', contaCaixaId)
      .single();

    if (
      !conta ||
      conta.tenant_id !== tenantId ||
      (conta.propriedade_id !== null && conta.propriedade_id !== propriedadeId)
    ) {
      throw forbiddenOrNotFoundError(
        'Conta bancária não encontrada ou pertencente a outra fazenda (bloqueio BOLA/IDOR).',
      );
    }
  }

  async gerarExtratoOfxExemplo(
    member: TenantMemberContext,
    propriedadeId: string,
    contaCaixaId: string,
    banco: BancoRuralHomologado,
  ): Promise<{ banco: BancoRuralHomologado; conteudoOfx: string }> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);
    await this.assertContaCaixaBelongsToProperty(db, prop.tenant_id, prop.id, contaCaixaId);

    const [{ data: pRows }, { data: lRows }] = await Promise.all([
      db
        .from('parcelas_financeiras')
        .select('*')
        .eq('propriedade_id', propriedadeId)
        .eq('status', 'pendente'),
      db
        .from('lancamentos_financeiros')
        .select('id, descricao, natureza')
        .eq('propriedade_id', propriedadeId)
        .is('deleted_at', null),
    ]);

    const lancMap = new Map((lRows ?? []).map((l) => [l.id, l]));
    const parcelasPendentes = (pRows ?? []).flatMap((p) => {
      const lanc = lancMap.get(p.lancamento_id);
      if (!lanc || (lanc.natureza !== 'despesa' && lanc.natureza !== 'receita')) {
        return [];
      }
      return [
        {
          id: p.id,
          descricao: lanc.descricao,
          dataVencimento: p.data_vencimento,
          valorLiquido: calcularLiquidoParcela({
            valorParcela: Number(p.valor_parcela),
            jurosMulta: Number(p.juros_multa),
            desconto: Number(p.desconto),
            valorRetencaoImposto: Number(p.valor_retencao_imposto),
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
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);
    await this.assertContaCaixaBelongsToProperty(db, prop.tenant_id, prop.id, contaCaixaId);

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

    const { data: existingRows } = await db
      .from('extratos_bancarios_itens')
      .select('fit_id')
      .eq('tenant_id', prop.tenant_id)
      .eq('conta_caixa_id', contaCaixaId);

    const fitIdsExistentes = new Set((existingRows ?? []).map((r) => r.fit_id));
    const novosRows: Array<{
      tenant_id: string;
      propriedade_id: string;
      conta_caixa_id: string;
      banco_origem: BancoRuralHomologado;
      fit_id: string;
      data_transacao: string;
      tipo_transacao: 'credito' | 'debito';
      valor: number;
      memo: string;
      documento_referencia: string | null;
      status_conciliacao: 'pendente';
    }> = [];

    let itensDuplicadosIgnorados = 0;
    for (const item of parsedItens) {
      if (fitIdsExistentes.has(item.fitId)) {
        itensDuplicadosIgnorados++;
        continue;
      }
      fitIdsExistentes.add(item.fitId);
      novosRows.push({
        tenant_id: prop.tenant_id,
        propriedade_id: prop.id,
        conta_caixa_id: contaCaixaId,
        banco_origem: input.banco,
        fit_id: item.fitId,
        data_transacao: item.dataTransacao,
        tipo_transacao: item.tipoTransacao,
        valor: item.valor,
        memo: item.memo,
        documento_referencia: item.documentoReferencia ?? null,
        status_conciliacao: 'pendente',
      });
    }

    if (novosRows.length > 0) {
      const { error: insErr } = await db.from('extratos_bancarios_itens').insert(novosRows);
      if (insErr) {
        throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao importar itens do extrato bancário.');
      }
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
      itensNovosImportados: novosRows.length,
      itensDuplicadosIgnorados,
      pendentesConciliacao: pendencias.itens,
    };
  }

  async listarPendenciasConciliacao(
    member: TenantMemberContext,
    propriedadeId: string,
    contaCaixaId: string,
  ): Promise<{ contaCaixaId: string; itens: ItemExtratoPersistidoDto[] }> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);
    await this.assertContaCaixaBelongsToProperty(db, prop.tenant_id, prop.id, contaCaixaId);

    const [{ data: extRows }, { data: pRows }, { data: lRows }] = await Promise.all([
      db
        .from('extratos_bancarios_itens')
        .select('*')
        .eq('tenant_id', prop.tenant_id)
        .eq('conta_caixa_id', contaCaixaId)
        .eq('status_conciliacao', 'pendente')
        .order('data_transacao', { ascending: false }),
      db
        .from('parcelas_financeiras')
        .select('*')
        .eq('propriedade_id', propriedadeId)
        .eq('status', 'pendente'),
      db
        .from('lancamentos_financeiros')
        .select('id, descricao, natureza, categoria_id')
        .eq('propriedade_id', propriedadeId)
        .is('deleted_at', null),
    ]);

    const lancMap = new Map((lRows ?? []).map((l) => [l.id, l]));
    const parcelasPendentes = (pRows ?? []).flatMap((p) => {
      const lanc = lancMap.get(p.lancamento_id);
      if (!lanc || (lanc.natureza !== 'despesa' && lanc.natureza !== 'receita')) {
        return [];
      }
      return [
        {
          id: p.id,
          lancamentoId: lanc.id,
          descricaoLancamento: lanc.descricao,
          dataVencimento: p.data_vencimento,
          valorParcela: Number(p.valor_parcela),
          valorRetencaoImposto: Number(p.valor_retencao_imposto),
          natureza: lanc.natureza,
          categoriaId: lanc.categoria_id,
        },
      ];
    });

    const pendentesBanco = extRows ?? [];
    const sugestoes = conciliarExtratoComParcelas({
      extratoItens: pendentesBanco.map((e) => ({
        fitId: e.fit_id,
        dataTransacao: e.data_transacao,
        tipoTransacao: e.tipo_transacao,
        valor: Number(e.valor),
        memo: e.memo,
        documentoReferencia: e.documento_referencia ?? undefined,
      })),
      parcelasPendentes,
    });
    const sugestaoPorFitId = new Map(sugestoes.map((s) => [s.fitId, s]));

    return {
      contaCaixaId,
      itens: pendentesBanco.map((e) => ({
        id: e.id,
        contaCaixaId: e.conta_caixa_id,
        bancoOrigem: e.banco_origem,
        fitId: e.fit_id,
        dataTransacao: e.data_transacao,
        tipoTransacao: e.tipo_transacao,
        valor: Number(e.valor),
        memo: e.memo,
        documentoReferencia: e.documento_referencia,
        statusConciliacao: e.status_conciliacao,
        sugestaoMatch: sugestaoPorFitId.get(e.fit_id) ?? {
          fitId: e.fit_id,
          dataTransacao: e.data_transacao,
          tipoTransacao: e.tipo_transacao,
          valor: Number(e.valor),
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
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);
    await this.assertContaCaixaBelongsToProperty(
      db,
      prop.tenant_id,
      prop.id,
      input.contaCaixaId,
    );

    const { data: extRows } = await db
      .from('extratos_bancarios_itens')
      .select('*')
      .eq('tenant_id', prop.tenant_id)
      .eq('conta_caixa_id', input.contaCaixaId)
      .eq('status_conciliacao', 'pendente');

    const byFitId = new Map((extRows ?? []).map((r) => [r.fit_id, r]));
    let processadosCount = 0;
    let parcelasBaixadasCount = 0;
    let lancamentosAvulsosCriadosCount = 0;

    for (const cmd of input.itens) {
      const storedItem = byFitId.get(cmd.fitId);
      if (!storedItem) continue;

      if (cmd.parcelaId) {
        const { data: parcelaRow } = await db
          .from('parcelas_financeiras')
          .select('*')
          .eq('id', cmd.parcelaId)
          .eq('propriedade_id', propriedadeId)
          .single();
        if (!parcelaRow || parcelaRow.tenant_id !== prop.tenant_id) {
          throw forbiddenOrNotFoundError();
        }

        const retencaoNum = Number(parcelaRow.valor_retencao_imposto);
        await this.baixarParcelaFinanceira(member, parcelaRow.id, {
          dataPagamento: storedItem.data_transacao,
          contaCaixaId: input.contaCaixaId,
          formaPagamento: 'transferencia',
          jurosMulta: Number(parcelaRow.juros_multa),
          desconto: Number(parcelaRow.desconto),
          valorRetencaoImposto: retencaoNum,
          detalheRetencaoImposto: retencaoNum > 0 ? { funrural: retencaoNum } : {},
        });

        await db
          .from('extratos_bancarios_itens')
          .update({
            status_conciliacao: 'conciliado',
            parcela_vinculada_id: parcelaRow.id,
            conciliado_em: new Date().toISOString(),
            conciliado_por: member.usuarioId,
          })
          .eq('id', storedItem.id);

        parcelasBaixadasCount++;
        processadosCount++;
        continue;
      }

      if (cmd.criarLancamentoAvulso) {
        const valorNum = Number(storedItem.valor);
        const categoriaPadrao =
          cmd.categoriaId ??
          (storedItem.tipo_transacao === 'credito'
            ? CATEGORIA_IDS.VENDA_GRAOS_SAFRA
            : CATEGORIA_IDS.ENERGIA_INTERNET_ESCRITORIO);
        const natureza = storedItem.tipo_transacao === 'credito' ? 'receita' : 'despesa';

        const lanc = await this.criarLancamentoFinanceiro(member, {
          propriedadeId,
          natureza,
          origem: 'manual',
          categoriaId: categoriaPadrao,
          centroOperacionalId: cmd.centroOperacionalId ?? null,
          descricao: cmd.descricao?.trim() || storedItem.memo,
          dataCompetencia: storedItem.data_transacao,
          quantidade: 1,
          unidade: 'un',
          valorUnitario: valorNum,
          valorTotal: valorNum,
          parcelas: [
            {
              numeroParcela: 1,
              totalParcelas: 1,
              dataVencimento: storedItem.data_transacao,
              dataPagamento: storedItem.data_transacao,
              valorParcela: valorNum,
              jurosMulta: 0,
              desconto: 0,
              valorRetencaoImposto: 0,
              detalheRetencaoImposto: {},
              valorPago: valorNum,
              status: 'pago',
              formaPagamento: 'transferencia',
              contaCaixaId: input.contaCaixaId,
            },
          ],
        });

        await db
          .from('extratos_bancarios_itens')
          .update({
            status_conciliacao: 'conciliado',
            lancamento_gerado_id: lanc.id,
            parcela_vinculada_id: lanc.parcelas[0]?.id ?? null,
            conciliado_em: new Date().toISOString(),
            conciliado_por: member.usuarioId,
          })
          .eq('id', storedItem.id);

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
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id, area_total_ha')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);

    const [{ data: rows }, espelho] = await Promise.all([
      db
        .from('contratos_producao_barter')
        .select('*')
        .eq('propriedade_id', propriedadeId)
        .order('data_vencimento_entrega', { ascending: true }),
      this.obterEspelhoRebanho(member, propriedadeId),
    ]);

    const contratos: ContratoBarterDto[] = (rows ?? []).map((r) => ({
      id: r.id,
      propriedadeId: r.propriedade_id,
      tipo: r.tipo,
      numeroContrato: r.numero_contrato,
      parceiroNome: r.parceiro_nome,
      produtoAgro: r.produto_agro,
      unidadeFisica: r.unidade_fisica,
      quantidadeComprometida: Number(r.quantidade_comprometida),
      precoFixadoUnitario:
        r.preco_fixado_unitario !== null ? Number(r.preco_fixado_unitario) : null,
      valorTotalEstimado:
        r.valor_total_estimado !== null ? Number(r.valor_total_estimado) : null,
      dataVencimentoEntrega: r.data_vencimento_entrega,
      status: r.status,
      observacoes: r.observacoes,
    }));

    const previsaoMap: Record<string, number> = {};
    if (espelho.totalPastoReal > 0) {
      previsaoMap['Boi Gordo'] = espelho.totalPastoReal * 18;
      previsaoMap['boi gordo'] = espelho.totalPastoReal * 18;
    }
    const areaHa = prop.area_total_ha !== null ? Number(prop.area_total_ha) : 0;
    if (areaHa > 0) {
      previsaoMap['Soja Comercial'] = Math.round(areaHa * 60);
      previsaoMap['soja comercial'] = Math.round(areaHa * 60);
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
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', input.propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);

    const valorEstimado =
      input.valorTotalEstimado ??
      (input.precoFixadoUnitario
        ? Number((input.precoFixadoUnitario * input.quantidadeComprometida).toFixed(2))
        : null);

    const { data: inserted, error } = await db
      .from('contratos_producao_barter')
      .insert({
        tenant_id: prop.tenant_id,
        propriedade_id: prop.id,
        tipo: input.tipo,
        numero_contrato: input.numeroContrato.trim(),
        parceiro_nome: input.parceiroNome.trim(),
        produto_agro: input.produtoAgro.trim(),
        unidade_fisica: input.unidadeFisica.trim(),
        quantidade_comprometida: input.quantidadeComprometida,
        preco_fixado_unitario: input.precoFixadoUnitario ?? null,
        valor_total_estimado: valorEstimado,
        data_vencimento_entrega: input.dataVencimentoEntrega,
        status: 'ativo',
        observacoes: input.observacoes?.trim() ?? null,
        criado_por: member.usuarioId,
      })
      .select('*')
      .single();

    if (error || !inserted) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Falha ao cadastrar contrato/Barter.');
    }

    return {
      id: inserted.id,
      propriedadeId: inserted.propriedade_id,
      tipo: inserted.tipo,
      numeroContrato: inserted.numero_contrato,
      parceiroNome: inserted.parceiro_nome,
      produtoAgro: inserted.produto_agro,
      unidadeFisica: inserted.unidade_fisica,
      quantidadeComprometida: Number(inserted.quantidade_comprometida),
      precoFixadoUnitario:
        inserted.preco_fixado_unitario !== null ? Number(inserted.preco_fixado_unitario) : null,
      valorTotalEstimado:
        inserted.valor_total_estimado !== null ? Number(inserted.valor_total_estimado) : null,
      dataVencimentoEntrega: inserted.data_vencimento_entrega,
      status: inserted.status,
      observacoes: inserted.observacoes,
    };
  }

  async atualizarStatusContratoBarter(
    member: TenantMemberContext,
    propriedadeId: string,
    contratoId: string,
    status: StatusContratoBarter,
  ): Promise<ContratoBarterDto> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanWriteProperty(member, prop.tenant_id, prop.id);

    const { data: updated, error } = await db
      .from('contratos_producao_barter')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', contratoId)
      .eq('propriedade_id', propriedadeId)
      .select('*')
      .single();

    if (error || !updated || updated.tenant_id !== prop.tenant_id) {
      throw forbiddenOrNotFoundError();
    }

    return {
      id: updated.id,
      propriedadeId: updated.propriedade_id,
      tipo: updated.tipo,
      numeroContrato: updated.numero_contrato,
      parceiroNome: updated.parceiro_nome,
      produtoAgro: updated.produto_agro,
      unidadeFisica: updated.unidade_fisica,
      quantidadeComprometida: Number(updated.quantidade_comprometida),
      precoFixadoUnitario:
        updated.preco_fixado_unitario !== null ? Number(updated.preco_fixado_unitario) : null,
      valorTotalEstimado:
        updated.valor_total_estimado !== null ? Number(updated.valor_total_estimado) : null,
      dataVencimentoEntrega: updated.data_vencimento_entrega,
      status: updated.status,
      observacoes: updated.observacoes,
    };
  }

  private mapSubscriptionRow(row: {
    id: string;
    tenant_id: string;
    plan_name: string;
    status: SubscriptionStatus;
    trial_ends_at: string;
    current_period_end: string | null;
    mp_preapproval_id: string | null;
    mp_payer_id: string | null;
  }): SubscriptionSummaryDto {
    const writeAllowed = isSubscriptionWriteAllowed({
      status: row.status,
      trialEndsAt: row.trial_ends_at,
      currentPeriodEnd: row.current_period_end,
    });
    const daysRemaining = computeSubscriptionDaysRemaining(row.trial_ends_at);
    const effectiveStatus: SubscriptionStatus =
      row.status === 'trialing' && !writeAllowed ? 'expired' : row.status;
    const planName: PlanoAssinatura =
      row.plan_name === 'gestao' || row.plan_name === 'enterprise'
        ? row.plan_name
        : 'essencial';
    return {
      id: row.id,
      tenantId: row.tenant_id,
      planName,
      status: effectiveStatus,
      trialEndsAt: row.trial_ends_at,
      currentPeriodEnd: row.current_period_end,
      mpPreapprovalId: row.mp_preapproval_id,
      mpPayerId: row.mp_payer_id,
      daysRemaining,
      isReadOnly: !writeAllowed,
    };
  }

  async obterAssinaturaTenant(member: TenantMemberContext): Promise<SubscriptionSummaryDto> {
    const db = this.userClient(member);
    const { data: rows } = await db
      .from('subscriptions')
      .select('*')
      .eq('tenant_id', member.tenantId)
      .limit(1);

    const row = rows?.[0];
    if (row) {
      return this.mapSubscriptionRow(row);
    }

    const trialEnds = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data: created } = await this.serviceClient
      .from('subscriptions')
      .upsert(
        {
          tenant_id: member.tenantId,
          plan_name: 'essencial',
          status: 'trialing',
          trial_ends_at: trialEnds,
          current_period_end: trialEnds,
        },
        { onConflict: 'tenant_id' },
      )
      .select('*')
      .single();

    if (created) {
      return this.mapSubscriptionRow(created);
    }

    return {
      id: randomUUID(),
      tenantId: member.tenantId,
      planName: 'essencial',
      status: 'trialing',
      trialEndsAt: trialEnds,
      currentPeriodEnd: trialEnds,
      mpPreapprovalId: null,
      mpPayerId: null,
      daysRemaining: 14,
      isReadOnly: false,
    };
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
    const current = await this.obterAssinaturaTenant(member);
    const db = this.userClient(member);

    const { data: rpcSub } = await db.rpc('rpc_billing_registrar_preapproval', {
      p_tenant_id: current.tenantId,
      p_plan_name: params.planName,
      p_mp_preapproval_id: params.mpPreapprovalId,
    });

    if (rpcSub && typeof rpcSub === 'object') {
      return {
        ...current,
        planName: params.planName,
        mpPreapprovalId: params.mpPreapprovalId,
      };
    }

    const { data: updated, error } = await this.serviceClient
      .from('subscriptions')
      .update({
        plan_name: params.planName,
        mp_preapproval_id: params.mpPreapprovalId,
        ...(params.mpPayerId !== undefined ? { mp_payer_id: params.mpPayerId } : {}),
        ...(params.status !== undefined ? { status: params.status } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('tenant_id', current.tenantId)
      .select('*')
      .single();

    if (error || !updated) {
      return {
        ...current,
        planName: params.planName,
        mpPreapprovalId: params.mpPreapprovalId,
      };
    }

    return this.mapSubscriptionRow(updated);
  }

  async atualizarAssinaturaPorWebhookMercadoPago(params: {
    mpPreapprovalId?: string;
    tenantId?: string;
    mpPayerId?: string;
    status: SubscriptionStatus;
  }): Promise<SubscriptionSummaryDto | null> {
    let query = this.serviceClient.from('subscriptions').select('*');
    if (params.tenantId) {
      query = query.eq('tenant_id', params.tenantId);
    } else if (params.mpPreapprovalId) {
      query = query.eq('mp_preapproval_id', params.mpPreapprovalId);
    } else {
      return null;
    }

    const { data: rows } = await query.limit(1);
    const row = rows?.[0];
    if (!row) return null;

    const nextPeriodEnd =
      params.status === 'active'
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        : row.current_period_end;

    const { data: updated } = await this.serviceClient
      .from('subscriptions')
      .update({
        status: params.status,
        ...(params.mpPreapprovalId ? { mp_preapproval_id: params.mpPreapprovalId } : {}),
        ...(params.mpPayerId ? { mp_payer_id: params.mpPayerId } : {}),
        current_period_end: nextPeriodEnd,
        updated_at: new Date().toISOString(),
      })
      .eq('id', row.id)
      .select('*')
      .single();

    return updated ? this.mapSubscriptionRow(updated) : this.mapSubscriptionRow(row);
  }

  async atualizarPermissaoSuporteLgpd(
    member: TenantMemberContext,
    propriedadeId: string,
    allowSupportAccess: boolean,
  ): Promise<{ tenantId: string; propriedadeId: string; allowSupportAccess: boolean }> {
    const db = this.userClient(member);
    const { data: prop } = await db
      .from('propriedades')
      .select('id, tenant_id')
      .eq('id', propriedadeId)
      .single();
    if (!prop) throw forbiddenOrNotFoundError();
    assertCanReadProperty(member, prop.tenant_id, prop.id);
    if (member.papel === 'contador') {
      throw forbiddenRoleError();
    }

    await Promise.all([
      db
        .from('tenants')
        .update({ allow_support_access: allowSupportAccess, updated_at: new Date().toISOString() })
        .eq('id', prop.tenant_id),
      db
        .from('propriedades')
        .update({ allow_support_access: allowSupportAccess, updated_at: new Date().toISOString() })
        .eq('tenant_id', prop.tenant_id),
    ]);

    return {
      tenantId: prop.tenant_id,
      propriedadeId: prop.id,
      allowSupportAccess,
    };
  }

  async listarContasSuperAdmin(principal: AuthPrincipal): Promise<AdminAccountSummaryDto[]> {
    assertIsSuperAdmin(principal);

    if (principal.rawAccessToken) {
      const userDb = createOlhoUserClient({
        supabaseUrl: this.config.supabaseUrl,
        supabaseAnonKey: this.config.supabaseAnonKey,
        accessToken: principal.rawAccessToken,
      });
      const { data: rpcAccounts, error: rpcErr } = await userDb.rpc(
        'rpc_admin_listar_contas_mestre',
      );
      if (!rpcErr && Array.isArray(rpcAccounts)) {
        return rpcAccounts as unknown as AdminAccountSummaryDto[];
      }
    }

    const [
      { data: props },
      { data: subs },
      { data: tenants },
      { data: members },
      { data: perfis },
      { data: inscricoes },
    ] = await Promise.all([
      this.serviceClient
        .from('propriedades')
        .select('id, tenant_id, nome, municipio, uf, allow_support_access, created_at')
        .is('deleted_at', null)
        .order('created_at', { ascending: false }),
      this.serviceClient.from('subscriptions').select('*'),
      this.serviceClient.from('tenants').select('id, nome, allow_support_access'),
      this.serviceClient
        .from('membros_tenant')
        .select('tenant_id, usuario_id, papel')
        .eq('papel', 'proprietario'),
      this.serviceClient.from('perfis_usuarios').select('id, nome_completo'),
      this.serviceClient
        .from('inscricoes_fiscais')
        .select('propriedade_id, documento')
        .eq('principal', true),
    ]);

    const subByTenant = new Map((subs ?? []).map((s) => [s.tenant_id, s]));
    const tenantById = new Map((tenants ?? []).map((t) => [t.id, t]));
    const ownerByTenant = new Map((members ?? []).map((m) => [m.tenant_id, m.usuario_id]));
    const perfilById = new Map((perfis ?? []).map((p) => [p.id, p]));
    const docByProp = new Map((inscricoes ?? []).map((i) => [i.propriedade_id, i.documento]));

    const items: AdminAccountSummaryDto[] = [];
    for (const p of props ?? []) {
      const subRow = subByTenant.get(p.tenant_id);
      const subDto = subRow
        ? this.mapSubscriptionRow(subRow)
        : {
            status: 'trialing' as SubscriptionStatus,
            planName: 'essencial' as PlanoAssinatura,
            trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
            daysRemaining: 14,
          };

      const ownerId = ownerByTenant.get(p.tenant_id);
      const perfil = ownerId ? perfilById.get(ownerId) : undefined;
      const tenant = tenantById.get(p.tenant_id);
      const allow =
        tenant?.allow_support_access ?? p.allow_support_access ?? true;

      items.push({
        tenantId: p.tenant_id,
        propriedadeId: p.id,
        nomeFazenda: p.nome,
        municipio: p.municipio,
        uf: p.uf,
        nomeProdutor: perfil?.nome_completo ?? tenant?.nome ?? 'Produtor Rural',
        email: `${p.nome.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@produtor.agro`,
        cpfCnpj: docByProp.get(p.id) ?? null,
        subscriptionStatus: subDto.status,
        planName: subDto.planName,
        trialEndsAt: subDto.trialEndsAt,
        daysRemaining: subDto.daysRemaining,
        allowSupportAccess: allow,
        createdAt: p.created_at,
      });
    }

    return items;
  }

  async listarAuditLogsSuperAdmin(principal: AuthPrincipal): Promise<AdminAuditLogDto[]> {
    assertIsSuperAdmin(principal);
    if (principal.rawAccessToken) {
      const userDb = createOlhoUserClient({
        supabaseUrl: this.config.supabaseUrl,
        supabaseAnonKey: this.config.supabaseAnonKey,
        accessToken: principal.rawAccessToken,
      });
      const { data: rpcLogs, error: rpcErr } = await userDb.rpc('rpc_admin_listar_audit_logs');
      if (!rpcErr && Array.isArray(rpcLogs)) {
        return rpcLogs as unknown as AdminAuditLogDto[];
      }
    }
    const { data: rows } = await this.serviceClient
      .from('admin_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    return (rows ?? []).map((r) => ({
      id: r.id,
      adminId: r.admin_id,
      targetUserId: r.target_user_id,
      targetTenantId: r.target_tenant_id,
      action: r.action,
      reason: r.reason,
      ipAddress: r.ip_address,
      createdAt: r.created_at,
    }));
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

    const contas = await this.listarContasSuperAdmin(principal);
    const contaAlvo = contas.find((c) => c.tenantId === input.targetTenantId);

    if (contaAlvo) {
      if (!contaAlvo.allowSupportAccess) {
        throw lgpdSupportAccessRevokedError();
      }
      const userDb = createOlhoUserClient({
        supabaseUrl: this.config.supabaseUrl,
        supabaseAnonKey: this.config.supabaseAnonKey,
        accessToken: principal.rawAccessToken,
      });
      const { data: rpcId, error: rpcErr } = await userDb.rpc(
        'rpc_registrar_acesso_suporte_admin',
        {
          p_target_tenant_id: contaAlvo.tenantId,
          p_target_user_id: input.targetUserId ?? null,
          p_action: 'impersonate_start',
          p_reason: input.reason.trim(),
          p_ip_address: input.ipAddress ?? null,
        },
      );
      if (rpcErr && /LGPD_SUPPORT_ACCESS_REVOKED/i.test(rpcErr.message)) {
        throw lgpdSupportAccessRevokedError();
      }
      return {
        auditLogId: rpcId ? String(rpcId) : randomUUID(),
        targetTenantId: contaAlvo.tenantId,
        targetPropriedadeId: contaAlvo.propriedadeId,
        nomeFazenda: contaAlvo.nomeFazenda,
        nomeProdutor: contaAlvo.nomeProdutor,
        emailProdutor: contaAlvo.email,
        allowSupportAccess: contaAlvo.allowSupportAccess,
        startedAt: new Date().toISOString(),
      };
    }

    const [{ data: tenantRows }, { data: propRows }, { data: memberRows }] = await Promise.all([
      this.serviceClient
        .from('tenants')
        .select('id, nome, allow_support_access')
        .eq('id', input.targetTenantId)
        .limit(1),
      this.serviceClient
        .from('propriedades')
        .select('id, nome, allow_support_access')
        .eq('tenant_id', input.targetTenantId)
        .is('deleted_at', null)
        .limit(1),
      this.serviceClient
        .from('membros_tenant')
        .select('usuario_id')
        .eq('tenant_id', input.targetTenantId)
        .eq('papel', 'proprietario')
        .limit(1),
    ]);

    const tenant = tenantRows?.[0];
    const prop = propRows?.[0];
    if (!tenant || !prop) {
      throw forbiddenPropertyError('Fazenda/conta solicitada não encontrada.');
    }

    const allow = tenant.allow_support_access ?? prop.allow_support_access ?? true;
    if (!allow) {
      throw lgpdSupportAccessRevokedError();
    }

    const targetUserId = input.targetUserId ?? memberRows?.[0]?.usuario_id ?? null;

    const userDb = createOlhoUserClient({
      supabaseUrl: this.config.supabaseUrl,
      supabaseAnonKey: this.config.supabaseAnonKey,
      accessToken: principal.rawAccessToken,
    });

    let auditLogId: string = randomUUID();
    const { data: rpcId, error: rpcErr } = await userDb.rpc(
      'rpc_registrar_acesso_suporte_admin',
      {
        p_target_tenant_id: tenant.id,
        p_target_user_id: targetUserId,
        p_action: 'impersonate_start',
        p_reason: input.reason.trim(),
        p_ip_address: input.ipAddress ?? null,
      },
    );

    if (!rpcErr && rpcId) {
      auditLogId = String(rpcId);
    } else {
      const { data: insertedLog } = await this.serviceClient
        .from('admin_audit_logs')
        .insert({
          admin_id: principal.usuarioId,
          target_user_id: targetUserId,
          target_tenant_id: tenant.id,
          action: 'impersonate_start',
          reason: input.reason.trim(),
          ip_address: input.ipAddress ?? null,
        })
        .select('id')
        .single();
      if (insertedLog?.id) {
        auditLogId = insertedLog.id;
      }
    }

    return {
      auditLogId,
      targetTenantId: tenant.id,
      targetPropriedadeId: prop.id,
      nomeFazenda: prop.nome,
      nomeProdutor: tenant.nome,
      emailProdutor: `${prop.nome.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@produtor.agro`,
      allowSupportAccess: allow,
      startedAt: new Date().toISOString(),
    };
  }
}
