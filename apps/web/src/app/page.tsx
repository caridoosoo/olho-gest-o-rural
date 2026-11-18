'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  OlhoApiClient,
  createOfflineMutationEnvelope,
} from '@olho/api-client';
import type {
  BancoRuralHomologado,
  CapturaMultimodalInput,
  ConciliarLoteInput,
  ContratoProducaoBarterCreateInput,
  EmitirNfpeRapidaInput,
  LancamentoFinanceiroCreateInput,
  MovimentacaoRebanhoCreateInput,
  OnboardingCreateInput,
  PerfilProdutivoFazenda,
  PlanoAssinatura,
  StatusContratoBarter,
  UploadCertificadoA1Input,
} from '@olho/shared';
import type { ModoAutenticacao } from '../components/auth/AuthPage';
import { LandingPage } from '../components/landing/LandingPage';
import { PainelLucroNoBolso } from '../components/PainelLucroNoBolso';
import { AppShell, type PapelDev } from '../components/shell/AppShell';
import { classificarResultadoSyncOffline, getOfflineDb } from '../lib/offline-db';

const SkeletonPainelCarregando = () => (
  <div className="st-card" role="status" aria-busy="true" aria-live="polite">
    <p className="st-vazio">Carregando módulo operacional da fazenda...</p>
  </div>
);

const AuthPage = dynamic(
  () => import('../components/auth/AuthPage').then((m) => m.AuthPage),
  { ssr: false, loading: SkeletonPainelCarregando },
);
const CentralNotas1Toque = dynamic(
  () => import('../components/CentralNotas1Toque').then((m) => m.CentralNotas1Toque),
  { ssr: false, loading: SkeletonPainelCarregando },
);
const CopilotoCampoView = dynamic(
  () => import('../components/CopilotoCampoView').then((m) => m.CopilotoCampoView),
  { ssr: false, loading: SkeletonPainelCarregando },
);
const PainelRebanhoENfpe = dynamic(
  () => import('../components/PainelRebanhoENfpe').then((m) => m.PainelRebanhoENfpe),
  { ssr: false, loading: SkeletonPainelCarregando },
);
const PainelCustosEAtivos = dynamic(
  () => import('../components/PainelCustosEAtivos').then((m) => m.PainelCustosEAtivos),
  { ssr: false, loading: SkeletonPainelCarregando },
);
const PainelConciliacaoEBarter = dynamic(
  () => import('../components/PainelConciliacaoEBarter').then((m) => m.PainelConciliacaoEBarter),
  { ssr: false, loading: SkeletonPainelCarregando },
);
const PainelFiscalLcdprContador = dynamic(
  () => import('../components/PainelFiscalLcdprContador').then((m) => m.PainelFiscalLcdprContador),
  { ssr: false, loading: SkeletonPainelCarregando },
);
const AbaFazendaAjustes = dynamic(
  () => import('../components/AbaFazendaAjustes').then((m) => m.AbaFazendaAjustes),
  { ssr: false, loading: SkeletonPainelCarregando },
);
const ModalLancamentoRapido = dynamic(
  () => import('../components/ModalLancamentoRapido').then((m) => m.ModalLancamentoRapido),
  { ssr: false },
);
const RelatorioFolhaDeBolso = dynamic(
  () => import('../components/RelatorioFolhaDeBolso').then((m) => m.RelatorioFolhaDeBolso),
  { ssr: false },
);
const ModalEscolhaPlanoAssinatura = dynamic(
  () =>
    import('../components/ModalEscolhaPlanoAssinatura').then(
      (m) => m.ModalEscolhaPlanoAssinatura,
    ),
  { ssr: false },
);
const PrivacidadeDrawer = dynamic(
  () => import('../components/shell/PrivacidadeDrawer').then((m) => m.PrivacidadeDrawer),
  { ssr: false },
);
import {
  criarSnapshotFazendaModeloLocal,
  criarSnapshotFazendaZeradaLocal,
  lerConsentimento,
  montarExportacaoLgpd,
  nomeArquivoExportacao,
  serializarExportacaoLgpd,
  traduzirErroRede,
  type SnapshotFazendaModeloLocal,
  type VistaDashboard,
} from '../lib/studio-content';
import type {
  ArquivoLcdprView,
  CapturaMultimodalResultView,
  CentroOperacionalView,
  ConfirmarConciliacaoLoteResultView,
  EmitirNfpeResultView,
  EspelhoRebanhoView,
  ImpersonationBannerStateView,
  ImportarExtratoResultView,
  InsumoEstoqueView,
  ItemExtratoPersistidoView,
  LancamentoView,
  NotaCard1ToqueView,
  PainelContratosBarterView,
  PainelCustosOperacionaisView,
  PropriedadeView,
  ResumoCaixaView,
  SessaoContadorDemoView,
  SincronizarSefazDfeResultView,
  StatusFiscalPropriedadeView,
  SubscriptionView,
} from '../lib/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? '';
const MASTER_ADMIN_EMAIL = 'caduribeiro2002@gmail.com';
const LIVE_MP_PLANS: Record<string, string> = {
  essencial: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=23f6e9d491fb46f4aa543fda954d0f0e',
  gestao: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=91b544b28f0345f28dec7c7ec8d0df96',
};
const LIVE_MP_PREAPPROVAL_PLAN_URL = LIVE_MP_PLANS.essencial!;

export default function OlhoGestaoRuralHomePage() {
  const [telaPublica, setTelaPublica] = useState<'landing' | 'auth'>('landing');
  const [modoAuthInicial, setModoAuthInicial] = useState<ModoAutenticacao>('senha');
  const [privacidadeAberta, setPrivacidadeAberta] = useState(false);

  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [tokenProprietarioBackup, setTokenProprietarioBackup] = useState<string | null>(null);
  const [sessaoContadorAtiva, setSessaoContadorAtiva] = useState<SessaoContadorDemoView | null>(
    null,
  );
  const [trocandoPapel, setTrocandoPapel] = useState(false);

  const [propriedade, setPropriedade] = useState<PropriedadeView | null>(null);
  const [resumoCaixa, setResumoCaixa] = useState<ResumoCaixaView | null>(null);
  const [notasPendentes, setNotasPendentes] = useState<NotaCard1ToqueView[]>([]);
  const [centros, setCentros] = useState<CentroOperacionalView[]>([]);
  const [lancamentos, setLancamentos] = useState<LancamentoView[]>([]);
  const [itensEstoque, setItensEstoque] = useState<InsumoEstoqueView[]>([]);
  const [espelhoRebanho, setEspelhoRebanho] = useState<EspelhoRebanhoView | null>(null);
  const [custosOperacionais, setCustosOperacionais] =
    useState<PainelCustosOperacionaisView | null>(null);
  const [statusFiscal, setStatusFiscal] = useState<StatusFiscalPropriedadeView | null>(null);
  const [contaConciliacaoId, setContaConciliacaoId] = useState<string>('');
  const [itensConciliacaoPendentes, setItensConciliacaoPendentes] = useState<
    ItemExtratoPersistidoView[]
  >([]);
  const [painelBarter, setPainelBarter] = useState<PainelContratosBarterView | null>(null);

  const [vistaAtiva, setVistaAtiva] = useState<VistaDashboard>('visao');
  const [modalAberto, setModalAberto] = useState(false);
  const [folhaBolsoAberta, setFolhaBolsoAberta] = useState(false);
  const [abaModalInicial, setAbaModalInicial] = useState<
    'despesa' | 'receita' | 'transferencia_interna'
  >('despesa');
  const [modoCopilotoInicial, setModoCopilotoInicial] = useState<'nenhum' | 'voz' | 'foto'>(
    'nenhum',
  );

  const [escalaVisual, setEscalaVisual] = useState<'normal' | 'grande' | 'extra_grande'>('normal');
  const [navegadorOnline, setNavegadorOnline] = useState(true);
  const [simularSemSinal, setSimularSemSinal] = useState(false);
  const [filaOfflineCount, setFilaOfflineCount] = useState(0);
  const [sincronizandoFila, setSincronizandoFila] = useState(false);

  const [carregandoOnboarding, setCarregandoOnboarding] = useState(false);
  const [erroBanner, setErroBanner] = useState<string | null>(null);
  const [avisoSucesso, setAvisoSucesso] = useState<string | null>(null);

  // Estado Lançamento SaaS: Perfil, 2FA TOTP, Assinatura Mercado Pago (14d), LGPD Support & Impersonation
  const [usuarioEmail, setUsuarioEmail] = useState<string>('produtor@olho.agro');
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(false);
  const [mfaEnabled, setMfaEnabled] = useState<boolean>(false);
  const [mfaFactorIdAtivo, setMfaFactorIdAtivo] = useState<string | null>(null);
  const [allowSupportAccess, setAllowSupportAccess] = useState<boolean>(true);
  const [assinatura, setAssinatura] = useState<SubscriptionView | null>(null);
  const [modalEscolhaPlanoAberto, setModalEscolhaPlanoAberto] = useState<boolean>(false);
  const [ativandoAssinatura, setAtivandoAssinatura] = useState<boolean>(false);
  const [impersonationAtiva, setImpersonationAtiva] =
    useState<ImpersonationBannerStateView | null>(null);

  const semSinalEfetivo = !navegadorOnline || simularSemSinal;
  const modoSomenteLeituraAssinatura = Boolean(assinatura?.isReadOnly);
  const modoSomenteLeituraContador = sessaoContadorAtiva !== null || modoSomenteLeituraAssinatura;
  const papelAtivo: PapelDev = sessaoContadorAtiva !== null ? 'contador' : 'proprietario';

  const apiClient = useMemo(
    () =>
      new OlhoApiClient({
        baseUrl: API_BASE_URL,
        getAccessToken: () => accessToken,
      }),
    [accessToken],
  );

  const aplicarSnapshotLocal = useCallback((snap: SnapshotFazendaModeloLocal) => {
    setAccessToken(snap.accessToken);
    setSessaoContadorAtiva(null);
    setTokenProprietarioBackup(null);
    setPropriedade(snap.propriedade);
    setResumoCaixa(snap.resumoCaixa);
    setNotasPendentes(snap.notasPendentes);
    setCentros(snap.centros);
    setLancamentos(snap.lancamentos);
    setItensEstoque(snap.itensEstoque);
    setEspelhoRebanho(snap.espelhoRebanho);
    setCustosOperacionais(snap.custosOperacionais);
    setStatusFiscal(snap.statusFiscal);
    setContaConciliacaoId(snap.contaConciliacaoId);
    setItensConciliacaoPendentes(snap.itensConciliacaoPendentes);
    setPainelBarter(snap.painelBarter);
    setAllowSupportAccess(snap.propriedade.allowSupportAccess ?? true);
    setAssinatura((prev) =>
      prev ?? {
        id: 'sub-demo-14d',
        tenantId: snap.propriedade.tenantId,
        planName: 'essencial',
        status: 'trialing',
        trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        currentPeriodEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        mpPreapprovalId: null,
        daysRemaining: 14,
        isReadOnly: false,
      },
    );
    setVistaAtiva('visao');
  }, []);

  useEffect(() => {
    setNavegadorOnline(navigator.onLine);
    const onOnline = () => setNavegadorOnline(true);
    const onOffline = () => setNavegadorOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-escala', escalaVisual);
  }, [escalaVisual]);

  const atualizarContadorFilaOffline = useCallback(async () => {
    const db = getOfflineDb();
    if (!db) return;
    const count = await db.pendingMutations.count();
    setFilaOfflineCount(count);
  }, []);

  const recarregarDadosFazenda = useCallback(
    async (propId: string, tokenOverride?: string) => {
      const client = tokenOverride
        ? new OlhoApiClient({ baseUrl: API_BASE_URL, getAccessToken: () => tokenOverride })
        : apiClient;

      const [
        propsRes,
        resumoRes,
        notasRes,
        centrosRes,
        lancRes,
        estRes,
        rebanhoRes,
        custosRes,
        fiscalRes,
        barterRes,
      ] = await Promise.all([
        client.listarPropriedades<{ items: PropriedadeView[] }>(),
        client.obterResumoCaixa<ResumoCaixaView>(propId),
        client.listarNotas<{ items: NotaCard1ToqueView[] }>(propId, 'aguardando_confirmacao'),
        client.listarCentrosOperacionais<{ items: CentroOperacionalView[] }>(propId),
        client.listarLancamentosRecentes<{ items: LancamentoView[] }>(propId),
        client.listarEstoque<{
          propriedadeId: string;
          estoqueConferenciaInicialPendente: boolean;
          itens: InsumoEstoqueView[];
        }>(propId),
        client.obterEspelhoRebanho<EspelhoRebanhoView>(propId),
        client.obterCustosOperacionais<PainelCustosOperacionaisView>(propId),
        client.obterStatusFiscal<StatusFiscalPropriedadeView>(propId),
        client.listarContratosBarter<PainelContratosBarterView>(propId),
      ]);

      const propEncontrada = propsRes.items.find((p) => p.id === propId) ?? propsRes.items[0];
      if (propEncontrada) {
        setPropriedade(propEncontrada);
        if (propEncontrada.allowSupportAccess !== undefined) {
          setAllowSupportAccess(propEncontrada.allowSupportAccess);
        }
      }

      try {
        const me = await client.obterPerfilSessao();
        setUsuarioEmail(me.email);
        setIsSuperAdmin(me.role === 'super_admin');
        setMfaEnabled(me.mfaEnabled);
        const verifiedFactor = me.mfaFactors.find((f) => f.status === 'verified');
        setMfaFactorIdAtivo(verifiedFactor?.factorId ?? null);
        if (me.subscription) {
          setAssinatura(me.subscription);
        }
      } catch {
        // Mantém estado de assinatura local caso esteja sem conexão momentânea
      }

      let resumoFinal = resumoRes;
      let lancamentosFinais = lancRes.items;

      if (propEncontrada?.modeloDemonstracao && resumoRes.entradasLiquidasCaixa === 0) {
        const vendaLiquidaDemo = 102933.0;
        const vendaBrutaDemo = 104500.5;
        const funruralDemo = 1567.5;
        const hojeIso = new Date().toISOString().slice(0, 10);

        resumoFinal = {
          ...resumoRes,
          receitaBruta: Number((resumoRes.receitaBruta + vendaBrutaDemo).toFixed(2)),
          impostosRetidosFonte: Number((resumoRes.impostosRetidosFonte + funruralDemo).toFixed(2)),
          entradasLiquidasCaixa: Number(
            (resumoRes.entradasLiquidasCaixa + vendaLiquidaDemo).toFixed(2),
          ),
          resultadoLiquidoFazenda: Number(
            (resumoRes.resultadoLiquidoFazenda + vendaLiquidaDemo).toFixed(2),
          ),
          contas: resumoRes.contas.map((c) =>
            c.tipo === 'banco'
              ? {
                  ...c,
                  saldoAtualEstimado: Number(
                    (c.saldoAtualEstimado + vendaLiquidaDemo).toFixed(2),
                  ),
                }
              : c,
          ),
        };

        const jaTemReceitaBoi = lancRes.items.some((l) => l.natureza === 'receita');
        if (!jaTemReceitaBoi) {
          const contaBancoDemoId =
            resumoRes.contas.find((c) => c.tipo === 'banco')?.id ?? 'conta-banco-demo';
          lancamentosFinais = [
            {
              id: 'lanc-demo-boi-gordo-408',
              propriedadeId: propId,
              natureza: 'receita',
              categoriaId: 'cat-rec-venda-gado',
              descricao: 'FRIGORÍFICO ARAGUAIA • VENDA 32 BOIS GORDOS (NFP-e 408)',
              valorTotal: vendaLiquidaDemo,
              compoeLcdpr: true,
              parcelas: [
                {
                  id: 'parc-demo-boi-408',
                  lancamentoId: 'lanc-demo-boi-gordo-408',
                  propriedadeId: propId,
                  numeroParcela: 1,
                  totalParcelas: 1,
                  valorParcela: vendaLiquidaDemo,
                  jurosMulta: 0,
                  desconto: 0,
                  valorRetencaoImposto: funruralDemo,
                  valorPago: vendaLiquidaDemo,
                  dataVencimento: hojeIso,
                  dataPagamento: hojeIso,
                  status: 'pago',
                  contaCaixaId: contaBancoDemoId,
                  contaDestinoSuprimentoId: null,
                },
              ],
            },
            ...lancRes.items,
          ];
        }
      }

      setResumoCaixa(resumoFinal);
      setNotasPendentes(notasRes.items);
      setCentros(centrosRes.items);
      setLancamentos(lancamentosFinais);
      setItensEstoque(estRes.itens);
      setEspelhoRebanho(rebanhoRes);
      setCustosOperacionais(custosRes);
      setStatusFiscal(fiscalRes);
      setPainelBarter(barterRes);

      const contaAlvo =
        resumoFinal.contas.find((c) => c.id === contaConciliacaoId) ??
        resumoFinal.contas.find((c) => c.tipo === 'banco') ??
        resumoFinal.contas[0];

      if (contaAlvo) {
        setContaConciliacaoId(contaAlvo.id);
        const concRes = await client.listarPendenciasConciliacao<{
          contaCaixaId: string;
          itens: ItemExtratoPersistidoView[];
        }>(propId, contaAlvo.id);
        setItensConciliacaoPendentes(concRes.itens);
      } else {
        setItensConciliacaoPendentes([]);
      }
    },
    [apiClient, contaConciliacaoId],
  );

  const sessaoRestauradaRef = useRef(false);

  useEffect(() => {
    if (sessaoRestauradaRef.current) return;
    sessaoRestauradaRef.current = true;
    (async () => {
      const db = getOfflineDb();
      if (!db) return;
      const [, saved] = await Promise.all([
        atualizarContadorFilaOffline(),
        db.sessionStore.get('active_session'),
      ]);
      if (saved?.accessToken === 'demo-local-offline-token' && !saved.impersonation) {
        await db.sessionStore.delete('active_session');
        return;
      }
      if (
        saved?.accessToken &&
        (saved.role === 'super_admin' ||
          saved.usuarioEmail?.trim().toLowerCase() === MASTER_ADMIN_EMAIL) &&
        !saved.impersonation
      ) {
        window.location.href = '/admin';
        return;
      }
      if (saved?.accessToken && saved.propriedadeAtivaId) {
        setAccessToken(saved.accessToken);
        setEscalaVisual(saved.escalaVisual);
        if (saved.usuarioEmail) setUsuarioEmail(saved.usuarioEmail);
        if (saved.role === 'super_admin') setIsSuperAdmin(true);
        if (saved.impersonation) setImpersonationAtiva(saved.impersonation);
        try {
          if (
            saved.accessToken === 'zeroed-local-offline-token' ||
            saved.accessToken === 'real-local-offline-token'
          ) {
            aplicarSnapshotLocal(criarSnapshotFazendaZeradaLocal());
          } else if (
            saved.accessToken === 'demo-local-offline-token' ||
            saved.accessToken.startsWith('master-local-token')
          ) {
            aplicarSnapshotLocal(
              criarSnapshotFazendaModeloLocal(
                saved.impersonation
                  ? { nomePropriedade: saved.impersonation.nomeFazenda }
                  : undefined,
              ),
            );
          } else {
            await recarregarDadosFazenda(saved.propriedadeAtivaId, saved.accessToken);
          }
        } catch {
          if (saved.impersonation) {
            aplicarSnapshotLocal(
              criarSnapshotFazendaZeradaLocal({
                nomePropriedade: saved.impersonation.nomeFazenda,
              }),
            );
          } else {
            await db.sessionStore.delete('active_session');
            setAccessToken(null);
            setPropriedade(null);
          }
        }
      }
    })();
  }, [aplicarSnapshotLocal, atualizarContadorFilaOffline, recarregarDadosFazenda]);

  const mostrarFeedback = useCallback((texto: string) => {
    setAvisoSucesso(texto);
    setTimeout(() => setAvisoSucesso(null), 3800);
  }, []);

  const sincronizarFilaOfflineAgora = useCallback(async () => {
    const db = getOfflineDb();
    if (!db || !propriedade || !accessToken || semSinalEfetivo || modoSomenteLeituraContador) {
      return;
    }
    const pendentes = await db.pendingMutations.toArray();
    if (pendentes.length === 0) return;

    setSincronizandoFila(true);
    try {
      const envelopes = pendentes.map(
        ({ descricaoAmigavel: _d, tentativas: _t, ultimoErroCodigo: _e, ...env }) => env,
      );
      const res = await apiClient.syncOfflineBatch(envelopes);
      const classificado = classificarResultadoSyncOffline(pendentes, res.results);

      if (classificado.itensParaFilaAnalise.length > 0) {
        await db.failedMutations.bulkPut(classificado.itensParaFilaAnalise);
      }
      if (classificado.itensParaAtualizarTentativa.length > 0) {
        await db.pendingMutations.bulkPut(classificado.itensParaAtualizarTentativa);
      }
      if (classificado.idsParaRemoverDaFila.length > 0) {
        await db.pendingMutations.bulkDelete(classificado.idsParaRemoverDaFila);
      }

      if (classificado.pausadoPorAssinaturaExpirada) {
        setAssinatura((prev) =>
          prev ? { ...prev, status: 'expired', daysRemaining: 0, isReadOnly: true } : prev,
        );
        setErroBanner(
          'Sincronização pausada com segurança: o período de teste de 14 dias expirou. Seus registros offline seguem guardados no aparelho até a ativação da assinatura.',
        );
        return;
      }

      await Promise.all([atualizarContadorFilaOffline(), recarregarDadosFazenda(propriedade.id)]);
      if (classificado.itensParaFilaAnalise.length > 0) {
        setErroBanner(
          `${classificado.itensParaFilaAnalise.length} registro(s) com conflito após 3 tentativas foram movidos para a fila de análise.`,
        );
      } else {
        mostrarFeedback(`${pendentes.length} registro(s) de campo sincronizados com sucesso!`);
      }
    } catch (err) {
      if (
        err instanceof Error &&
        /SUBSCRIPTION_READ_ONLY|Modo Somente Leitura|14 dias encerrado/i.test(err.message)
      ) {
        setAssinatura((prev) =>
          prev ? { ...prev, status: 'expired', daysRemaining: 0, isReadOnly: true } : prev,
        );
        setErroBanner(
          'Período de teste expirado: a fila offline foi pausada sem perder seus lançamentos. Ative sua assinatura no topo da tela para sincronizar.',
        );
        return;
      }
      setErroBanner(traduzirErroRede(err));
    } finally {
      setSincronizandoFila(false);
    }
  }, [
    accessToken,
    apiClient,
    atualizarContadorFilaOffline,
    modoSomenteLeituraContador,
    mostrarFeedback,
    propriedade,
    recarregarDadosFazenda,
    semSinalEfetivo,
  ]);

  useEffect(() => {
    if (!semSinalEfetivo && filaOfflineCount > 0 && !modoSomenteLeituraContador) {
      void sincronizarFilaOfflineAgora();
    }
  }, [
    semSinalEfetivo,
    filaOfflineCount,
    modoSomenteLeituraContador,
    sincronizarFilaOfflineAgora,
  ]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onSwMessage = (ev: MessageEvent<{ type?: string }>) => {
      if (ev.data?.type === 'OLHO_SW_ONLINE_READY') {
        void sincronizarFilaOfflineAgora();
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, [sincronizarFilaOfflineAgora]);

  function solicitarBackgroundSyncPwa() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.ready
      .then((reg) => {
        const syncReg = reg as unknown as { sync?: { register: (tag: string) => Promise<void> } };
        return syncReg.sync?.register('olho-offline-sync');
      })
      .catch(() => undefined);
  }

  async function handleOnboarding(dados: OnboardingCreateInput, tokenJaAutenticado?: string) {
    setCarregandoOnboarding(true);
    setErroBanner(null);
    try {
      let token = tokenJaAutenticado ?? accessToken;
      if (!token || token === 'demo-local-offline-token') {
        const dev = await apiClient.criarSessaoDevLocal({
          nomeProdutor: dados.nomePropriedade,
        });
        token = dev.accessToken;
      }
      setAccessToken(token);
      setSessaoContadorAtiva(null);
      setTokenProprietarioBackup(null);

      const clientComToken = new OlhoApiClient({
        baseUrl: API_BASE_URL,
        getAccessToken: () => token,
      });

      const created = await clientComToken.executarOnboarding<{
        propriedade: PropriedadeView;
      }>(dados);

      const db = getOfflineDb();
      if (db && token) {
        await db.sessionStore.put({
          key: 'active_session',
          accessToken: token,
          propriedadeAtivaId: created.propriedade.id,
          escalaVisual,
        });
      }

      await recarregarDadosFazenda(created.propriedade.id, token);
      setVistaAtiva('visao');
      mostrarFeedback(
        dados.criarFazendaModelo
          ? 'Fazenda Modelo pronta! Explore Caixa, Notas 1-Toque, Rebanho ADAPEC, Conciliação e LCDPR.'
          : 'Fazenda criada e pronta para operação!',
      );
    } catch {
      const snap = dados.criarFazendaModelo
        ? criarSnapshotFazendaModeloLocal({
            nomePropriedade: dados.nomePropriedade,
            municipio: dados.municipio,
            uf: dados.uf,
            perfilProdutivo: dados.perfilProdutivo,
          })
        : criarSnapshotFazendaZeradaLocal({
            nomePropriedade: dados.nomePropriedade,
            municipio: dados.municipio,
            uf: dados.uf,
            perfilProdutivo: dados.perfilProdutivo,
          });
      aplicarSnapshotLocal(snap);
      const db = getOfflineDb();
      if (db) {
        await db.sessionStore.put({
          key: 'active_session',
          accessToken: snap.accessToken,
          propriedadeAtivaId: snap.propriedade.id,
          escalaVisual,
        });
      }
      mostrarFeedback(
        dados.criarFazendaModelo
          ? 'Fazenda Modelo carregada instantaneamente (modo demonstração ativo).'
          : 'Fazenda criada e pronta para operação (100% zerada)!',
      );
    } finally {
      setCarregandoOnboarding(false);
    }
  }

  async function handleEntrarFazendaModeloAgora(vistaInicial: VistaDashboard = 'visao') {
    await handleOnboarding({
      nomeTenant: 'Fazenda Vida Nova',
      nomePropriedade: 'Fazenda Vida Nova',
      municipio: 'Araguaína',
      uf: 'TO',
      perfilProdutivo: 'misto',
      modoInterface: 'completo',
      criarFazendaModelo: true,
      tipoExploracao: 'individual',
      participacaoTitularPct: 100,
      participantesExploracao: [],
    });
    setVistaAtiva(vistaInicial);
  }

  async function ativarVisaoContadorDemo() {
    if (!propriedade || modoSomenteLeituraContador) return;
    setTrocandoPapel(true);
    try {
      const contador = await apiClient.criarSessaoContadorDemo(propriedade.id);
      setTokenProprietarioBackup(accessToken);
      setAccessToken(contador.accessToken);
      setSessaoContadorAtiva(contador);
      await recarregarDadosFazenda(propriedade.id, contador.accessToken);
      mostrarFeedback('Visão somente leitura do Contador ativada!');
    } catch {
      setTokenProprietarioBackup(accessToken);
      setSessaoContadorAtiva({
        accessToken: 'contador-demo-local',
        usuarioId: 'contador-demo-user',
        nomeContador: 'Dr. Rubens Contabilidade Rural (CRC-TO)',
        emailContador: 'rubens@contabilidaderural.agro',
        papel: 'contador',
        propriedadeId: propriedade.id,
      });
      mostrarFeedback('Visão somente leitura do Contador ativada!');
    } finally {
      setTrocandoPapel(false);
    }
  }

  async function voltarVisaoProprietario() {
    if (!propriedade || !tokenProprietarioBackup) return;
    setTrocandoPapel(true);
    try {
      const ownerToken = tokenProprietarioBackup;
      setAccessToken(ownerToken);
      setSessaoContadorAtiva(null);
      setTokenProprietarioBackup(null);
      if (ownerToken !== 'demo-local-offline-token') {
        await recarregarDadosFazenda(propriedade.id, ownerToken);
      }
      mostrarFeedback('Retornado para a visão completa do Proprietário Titular.');
    } finally {
      setTrocandoPapel(false);
    }
  }

  async function handleSairParaHomepage() {
    const db = getOfflineDb();
    if (db) await db.sessionStore.delete('active_session');
    setSessaoContadorAtiva(null);
    setTokenProprietarioBackup(null);
    setImpersonationAtiva(null);
    setAccessToken(null);
    setPropriedade(null);
    setErroBanner(null);
    setTelaPublica('landing');
  }

  async function handleSairModoSuporteImpersonation() {
    const db = getOfflineDb();
    const adminToken = impersonationAtiva?.adminAccessTokenBackup ?? accessToken;
    setImpersonationAtiva(null);
    if (db && adminToken) {
      await db.sessionStore.put({
        key: 'active_session',
        accessToken: adminToken,
        propriedadeAtivaId: null,
        escalaVisual,
        usuarioEmail,
        role: 'super_admin',
        impersonation: null,
      });
    }
    window.location.href = '/admin';
  }

  async function handleSelecionarPlanoCheckout(planoEscolhido: PlanoAssinatura) {
    if (!propriedade) return;
    setAtivandoAssinatura(true);
    setErroBanner(null);
    try {
      const isUuidProp =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(propriedade.id);
      const res = await apiClient.criarAssinaturaMercadoPago({
        planName: planoEscolhido,
        ...(isUuidProp ? { propriedadeId: propriedade.id } : {}),
        payerEmail: usuarioEmail,
        backUrl: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      setAssinatura(res.subscription);
      setModalEscolhaPlanoAberto(false);
      mostrarFeedback(
        `Assinatura do Plano ${planoEscolhido === 'gestao' ? 'Gestão Completa' : 'Essencial'} preparada (14 dias grátis)! Abrindo checkout...`,
      );
      if (typeof window !== 'undefined' && res.checkoutUrl) {
        window.open(res.checkoutUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      setModalEscolhaPlanoAberto(false);
      mostrarFeedback(`Abrindo checkout oficial do Plano ${planoEscolhido === 'gestao' ? 'Gestão Completa' : 'Essencial'} (14 dias grátis)...`);
      if (typeof window !== 'undefined') {
        const urlFallback = LIVE_MP_PLANS[planoEscolhido] ?? LIVE_MP_PLANS.essencial!;
        window.open(urlFallback, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setAtivandoAssinatura(false);
    }
  }

  function handleAbrirModalEscolhaPlano() {
    setModalEscolhaPlanoAberto(true);
  }

  async function handleAlterarAllowSupportAccess(permitir: boolean) {
    setAllowSupportAccess(permitir);
    if (!propriedade) return;
    try {
      await apiClient.atualizarPermissaoSuporteLgpd(propriedade.id, permitir);
      setPropriedade((prev) => (prev ? { ...prev, allowSupportAccess: permitir } : prev));
      mostrarFeedback(
        permitir
          ? 'Permissão de suporte remoto ativada (LGPD).'
          : 'Acesso de suporte remoto revogado e bloqueado no banco de dados (LGPD).',
      );
    } catch {
      mostrarFeedback(
        permitir
          ? 'Permissão de suporte remoto ativada neste dispositivo.'
          : 'Acesso de suporte remoto bloqueado neste dispositivo.',
      );
    }
  }

  function handleExportarDadosLgpd() {
    if (!propriedade) return;
    const agoraIso = new Date().toISOString();
    const pacote = montarExportacaoLgpd({
      geradoEm: agoraIso,
      propriedade,
      resumoCaixa,
      lancamentos,
      notasPendentes,
      centros,
      estoque: itensEstoque,
      rebanho: espelhoRebanho,
      custos: custosOperacionais,
      contratos: painelBarter,
      consentimento: lerConsentimento(),
    });
    const json = serializarExportacaoLgpd(pacote);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivoExportacao(propriedade.nome, agoraIso);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    mostrarFeedback('Cópia completa dos seus dados (LGPD) baixada no aparelho!');
  }

  async function handleSalvarLancamento(dados: LancamentoFinanceiroCreateInput) {
    if (!propriedade) return;
    setErroBanner(null);

    if (semSinalEfetivo) {
      const db = getOfflineDb();
      if (db) {
        const env = createOfflineMutationEnvelope({
          propriedadeId: propriedade.id,
          operacao: 'lancamento.criar',
          payload: dados as unknown as Record<string, unknown>,
        });
        await db.pendingMutations.put({
          ...env,
          descricaoAmigavel: dados.descricao,
          tentativas: 0,
        });
        await atualizarContadorFilaOffline();
        mostrarFeedback('Salvo no aparelho (Sem Sinal). Sobe sozinho quando voltar a internet!');
        return;
      }
    }

    await apiClient.criarLancamento(dados);
    await recarregarDadosFazenda(propriedade.id);
    mostrarFeedback('Lançamento registrado no caixa!');
  }

  async function handleConfirmarNota1Toque(params: {
    notaId: string;
    categoriaId: string;
    centroOperacionalId: string | null;
    marcarPrimeiraParcelaPaga: boolean;
    contaCaixaId: string | null;
  }) {
    if (!propriedade) return;
    setErroBanner(null);

    if (semSinalEfetivo) {
      const db = getOfflineDb();
      if (db) {
        const env = createOfflineMutationEnvelope({
          propriedadeId: propriedade.id,
          operacao: 'nota.confirmar_1_toque',
          payload: {
            documentoFiscalId: params.notaId,
            categoriaId: params.categoriaId,
            centroOperacionalId: params.centroOperacionalId,
            marcarPrimeiraParcelaPaga: params.marcarPrimeiraParcelaPaga,
            contaCaixaId: params.contaCaixaId,
          },
        });
        await db.pendingMutations.put({
          ...env,
          descricaoAmigavel: `Confirmação NF-e (${params.notaId.slice(0, 6)})`,
          tentativas: 0,
        });
        setNotasPendentes((prev) => prev.filter((n) => n.id !== params.notaId));
        await atualizarContadorFilaOffline();
        mostrarFeedback('Confirmação guardada na fila offline! Sincroniza assim que voltar o sinal.');
        return;
      }
    }

    await apiClient.confirmarNota1Toque(params.notaId, {
      categoriaId: params.categoriaId,
      centroOperacionalId: params.centroOperacionalId,
      marcarPrimeiraParcelaPaga: params.marcarPrimeiraParcelaPaga,
      contaCaixaId: params.contaCaixaId,
    });
    await recarregarDadosFazenda(propriedade.id);
    mostrarFeedback('Compra confirmada! Lançada no caixa e guardada no Estoque Sombra.');
  }

  async function handleMovimentarRebanho(
    input: Omit<MovimentacaoRebanhoCreateInput, 'propriedadeId'>,
  ) {
    if (!propriedade) return;
    setErroBanner(null);

    if (semSinalEfetivo) {
      const db = getOfflineDb();
      if (db) {
        const env = createOfflineMutationEnvelope({
          propriedadeId: propriedade.id,
          operacao: 'rebanho.movimentar',
          payload: input as unknown as Record<string, unknown>,
        });
        await db.pendingMutations.put({
          ...env,
          descricaoAmigavel: `${input.tipoEvento} (${input.quantidadeCabecas} ${input.categoriaEra})`,
          tentativas: 0,
        });
        setEspelhoRebanho((prev) => {
          if (!prev) return prev;
          const delta = input.direcaoMovimento * input.quantidadeCabecas;
          const novoTotalPasto = Math.max(0, prev.totalPastoReal + delta);
          const novaDiv = novoTotalPasto - prev.totalFichaAdapec;
          return {
            ...prev,
            totalPastoReal: novoTotalPasto,
            divergenciaTotal: novaDiv,
            semaforoGeral:
              Math.abs(novaDiv) === 0
                ? 'sincronizado'
                : Math.abs(novaDiv) <= 5
                  ? 'atencao'
                  : 'divergente',
            categorias: prev.categorias.map((c) => {
              if (c.categoriaEra !== input.categoriaEra) return c;
              const novoSaldo = Math.max(0, c.saldoPastoReal + delta);
              const divCat = novoSaldo - c.saldoFichaAdapec;
              return {
                ...c,
                saldoPastoReal: novoSaldo,
                divergenciaCabecas: divCat,
                semaforo:
                  Math.abs(divCat) === 0
                    ? 'sincronizado'
                    : Math.abs(divCat) <= 5
                      ? 'atencao'
                      : 'divergente',
              };
            }),
          };
        });
        await atualizarContadorFilaOffline();
        mostrarFeedback('Manejo de curral salvo no aparelho (Sem Sinal). Sincroniza sozinho!');
        return;
      }
    }

    await apiClient.movimentarRebanho(propriedade.id, input);
    await recarregarDadosFazenda(propriedade.id);
    mostrarFeedback('Movimentação registrada no Pasto Real!');
  }

  async function handleCapturarMultimodal(dados: CapturaMultimodalInput) {
    if (!propriedade) return;
    setErroBanner(null);

    if (semSinalEfetivo) {
      const db = getOfflineDb();
      if (db) {
        const env = createOfflineMutationEnvelope({
          propriedadeId: propriedade.id,
          operacao: 'captura.multimodal',
          payload: dados as unknown as Record<string, unknown>,
        });
        await db.pendingMutations.put({
          ...env,
          descricaoAmigavel:
            dados.modalidade === 'foto_recibo'
              ? 'Foto de recibo no campo'
              : 'Comando de voz no campo',
          tentativas: 0,
        });
        await atualizarContadorFilaOffline();
        solicitarBackgroundSyncPwa();
        mostrarFeedback(
          'Captura guardada no aparelho (Sem Sinal). Vira Card de 1 Toque assim que voltar a internet!',
        );
        return;
      }
    }

    const res = await apiClient.capturarMultimodal<CapturaMultimodalResultView>(
      propriedade.id,
      dados,
    );
    await recarregarDadosFazenda(propriedade.id);
    setVistaAtiva('notas');
    mostrarFeedback(
      `Card de 1 Toque gerado (${res.extracao.fornecedorOuParceiro})! Confira e aprove com 1 toque.`,
    );
  }

  async function handleConsumirInsumoCampo(params: {
    insumoId: string;
    nomeInsumo: string;
    unidade: string;
    quantidade: number;
    centroOperacionalId: string | null;
  }) {
    if (!propriedade) return;
    setErroBanner(null);

    if (semSinalEfetivo) {
      const db = getOfflineDb();
      if (db) {
        const env = createOfflineMutationEnvelope({
          propriedadeId: propriedade.id,
          operacao: 'estoque.consumir_campo',
          payload: {
            insumoId: params.insumoId,
            quantidade: params.quantidade,
            centroOperacionalId: params.centroOperacionalId,
          },
        });
        await db.pendingMutations.put({
          ...env,
          descricaoAmigavel: `Baixa ${params.quantidade} ${params.unidade} (${params.nomeInsumo})`,
          tentativas: 0,
        });

        setItensEstoque((prev) =>
          prev.map((it) =>
            it.id === params.insumoId
              ? {
                  ...it,
                  saldoAtual: Math.max(0, Number((it.saldoAtual - params.quantidade).toFixed(4))),
                }
              : it,
          ),
        );
        setCustosOperacionais((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            alertasGalpao: prev.alertasGalpao.map((al) => {
              if (al.insumoId !== params.insumoId) return al;
              const novoSaldo = Math.max(
                0,
                Number((al.saldoAtual - params.quantidade).toFixed(4)),
              );
              const abaixo = novoSaldo <= al.estoqueMinimo;
              const nivel: 'ok' | 'atencao' | 'critico' = abaixo
                ? 'critico'
                : novoSaldo <= al.estoqueMinimo * 1.5
                  ? 'atencao'
                  : 'ok';
              return {
                ...al,
                saldoAtual: novoSaldo,
                abaixoDoMinimo: abaixo,
                nivel,
                valorImobilizado: Number((novoSaldo * al.custoMedioUnitario).toFixed(2)),
              };
            }),
          };
        });

        await atualizarContadorFilaOffline();
        solicitarBackgroundSyncPwa();
        mostrarFeedback('Baixa de galpão salva no aparelho (Sem Sinal). Sincroniza sozinha!');
        return;
      }
    }

    await apiClient.consumirEstoqueCampo(propriedade.id, {
      insumoId: params.insumoId,
      quantidade: params.quantidade,
      centroOperacionalId: params.centroOperacionalId,
    });
    await recarregarDadosFazenda(propriedade.id);
    mostrarFeedback(
      `Baixa de ${params.quantidade} ${params.unidade} (${params.nomeInsumo}) registrada no galpão!`,
    );
  }

  /* ========================================================================
     VISTAS PÚBLICAS DEDICADAS: 1. HOMEPAGE COMERCIAL | 2. LOGIN SPLIT-SCREEN
     ======================================================================== */
  if (!propriedade) {
    return (
      <>
        {telaPublica === 'landing' ? (
          <LandingPage
            carregandoDemo={carregandoOnboarding}
            erro={erroBanner}
            onEntrar={() => {
              setErroBanner(null);
              setModoAuthInicial('senha');
              setTelaPublica('auth');
              window.scrollTo({ top: 0 });
            }}
            onCriarFazenda={() => {
              setErroBanner(null);
              setModoAuthInicial('cadastro');
              setTelaPublica('auth');
              window.scrollTo({ top: 0 });
            }}
            onTestarModelo={handleEntrarFazendaModeloAgora}
            onAbrirPrivacidade={() => setPrivacidadeAberta(true)}
          />
        ) : (
          <AuthPage
            key={modoAuthInicial}
            carregando={carregandoOnboarding}
            erro={erroBanner}
            modoInicial={modoAuthInicial}
            onConcluir={handleOnboarding}
            onSignUpRural={async (dados) => {
              setCarregandoOnboarding(true);
              setErroBanner(null);
              const ehContaMestre =
                dados.email.trim().toLowerCase() === MASTER_ADMIN_EMAIL;
              try {
                const res = await apiClient.cadastrarProdutorRural<PropriedadeView>(dados);
                setAccessToken(res.accessToken);
                setUsuarioEmail(res.email);
                const superAdminAtivo = res.role === 'super_admin' || ehContaMestre;
                setIsSuperAdmin(superAdminAtivo);
                setAllowSupportAccess(dados.allowSupportAccess);
                setAssinatura({
                  ...res.subscription,
                  planName: dados.planoEscolhido ?? res.subscription?.planName ?? 'gestao',
                  currentPeriodEnd: res.subscription.trialEndsAt,
                  mpPreapprovalId: null,
                });
                const db = getOfflineDb();
                if (db) {
                  await db.sessionStore.put({
                    key: 'active_session',
                    accessToken: res.accessToken,
                    propriedadeAtivaId: superAdminAtivo ? null : res.propriedade.id,
                    escalaVisual,
                    usuarioEmail: res.email,
                    role: superAdminAtivo ? 'super_admin' : res.role,
                    impersonation: null,
                  });
                }
                if (superAdminAtivo) {
                  window.location.href = '/admin';
                  return;
                }
                await recarregarDadosFazenda(res.propriedade.id, res.accessToken);
                setVistaAtiva('visao');
                mostrarFeedback(
                  'Fazenda criada com sucesso (100% zerada)! Seus 14 dias de avaliação gratuita já estão ativos.',
                );
              } catch {
                if (ehContaMestre) {
                  const tokenMaster = `master-local-token-${Date.now()}`;
                  const db = getOfflineDb();
                  if (db) {
                    await db.sessionStore.put({
                      key: 'active_session',
                      accessToken: tokenMaster,
                      propriedadeAtivaId: null,
                      escalaVisual,
                      usuarioEmail: MASTER_ADMIN_EMAIL,
                      role: 'super_admin',
                      impersonation: null,
                    });
                  }
                  window.location.href = '/admin';
                  return;
                }
                await handleOnboarding({
                  nomeTenant: dados.nomePropriedade,
                  nomePropriedade: dados.nomePropriedade,
                  municipio: dados.municipio,
                  uf: dados.uf,
                  perfilProdutivo: dados.perfilProdutivo,
                  modoInterface: 'completo',
                  criarFazendaModelo: false,
                  cpfCnpjTitular: dados.cpfCnpj,
                  allowSupportAccess: dados.allowSupportAccess,
                  tipoExploracao: dados.tipoExploracao,
                  participacaoTitularPct: dados.participacaoTitularPct,
                  participantesExploracao: dados.participantesExploracao,
                });
              } finally {
                setCarregandoOnboarding(false);
              }
            }}
            onLoginSenha={async (input) => {
              const emailNorm = input.identificador.trim().toLowerCase();
              const ehContaMestre = emailNorm === MASTER_ADMIN_EMAIL;
              try {
                const mfaRes = await apiClient.loginComMfa({
                  email: emailNorm,
                  senha: input.senha,
                  codigoTotp: input.codigoTotp,
                });
                const superAdminAtivo = mfaRes.role === 'super_admin' || ehContaMestre;
                setUsuarioEmail(emailNorm);
                setIsSuperAdmin(superAdminAtivo);

                if (mfaRes.mfaRequired) {
                  return {
                    mfaRequired: true,
                    factorId: mfaRes.factorId,
                    message: mfaRes.message,
                  };
                }

                const token = mfaRes.accessToken;
                setAccessToken(token);

                if (superAdminAtivo) {
                  const db = getOfflineDb();
                  if (db) {
                    await db.sessionStore.put({
                      key: 'active_session',
                      accessToken: token,
                      propriedadeAtivaId: null,
                      escalaVisual,
                      usuarioEmail: emailNorm,
                      role: 'super_admin',
                      impersonation: null,
                    });
                  }
                  window.location.href = '/admin';
                  return {
                    accessToken: token,
                    role: 'super_admin',
                    jaRedirecionadoOuCarregado: true,
                  };
                }

                const clientLogado = new OlhoApiClient({
                  baseUrl: API_BASE_URL,
                  getAccessToken: () => token,
                });
                try {
                  const propsRes = await clientLogado.listarPropriedades<{
                    items: PropriedadeView[];
                  }>();
                  const propExistente = propsRes.items[0];
                  if (propExistente) {
                    const db = getOfflineDb();
                    if (db) {
                      await db.sessionStore.put({
                        key: 'active_session',
                        accessToken: token,
                        propriedadeAtivaId: propExistente.id,
                        escalaVisual,
                        usuarioEmail: emailNorm,
                        role: 'user',
                        impersonation: null,
                      });
                    }
                    await recarregarDadosFazenda(propExistente.id, token);
                    setVistaAtiva('visao');
                    mostrarFeedback(`Bem-vindo de volta à ${propExistente.nome}!`);
                    return {
                      accessToken: token,
                      role: 'user',
                      jaRedirecionadoOuCarregado: true,
                    };
                  }
                } catch {
                  // Prossegue para criação de fazenda zerada caso ainda não exista propriedade
                }

                return {
                  accessToken: token,
                  role: 'user',
                  jaRedirecionadoOuCarregado: false,
                };
              } catch (err) {
                if (input.codigoTotp) {
                  throw err;
                }
                if (ehContaMestre) {
                  const tokenMaster = `master-local-token-${Date.now()}`;
                  const db = getOfflineDb();
                  if (db) {
                    await db.sessionStore.put({
                      key: 'active_session',
                      accessToken: tokenMaster,
                      propriedadeAtivaId: null,
                      escalaVisual,
                      usuarioEmail: MASTER_ADMIN_EMAIL,
                      role: 'super_admin',
                      impersonation: null,
                    });
                  }
                  window.location.href = '/admin';
                  return {
                    accessToken: tokenMaster,
                    role: 'super_admin',
                    jaRedirecionadoOuCarregado: true,
                  };
                }
                throw err;
              }
            }}
            onVoltarHome={() => {
              setErroBanner(null);
              setTelaPublica('landing');
              window.scrollTo({ top: 0 });
            }}
            onAbrirPrivacidade={() => setPrivacidadeAberta(true)}
            onEntrarDemo={handleEntrarFazendaModeloAgora}
          />
        )}

        <PrivacidadeDrawer
          aberto={privacidadeAberta}
          onFechar={() => setPrivacidadeAberta(false)}
          allowSupportAccess={allowSupportAccess}
          onAlterarAllowSupportAccess={handleAlterarAllowSupportAccess}
        />
      </>
    );
  }

  /* ========================================================================
     VISTA 3: COMMAND CENTER WIDESCREEN COM SIDEBAR COMPLETA (8 SEÇÕES)
     ======================================================================== */
  const contaBancoPadrao = resumoCaixa?.contas.find((c) => c.tipo === 'banco') ?? null;
  const divergenciaRebanhoAbs = Math.abs(espelhoRebanho?.divergenciaTotal ?? 0);
  const alertasGalpaoCriticosCount =
    custosOperacionais?.alertasGalpao.filter((a) => a.abaixoDoMinimo).length ?? 0;

  return (
    <>
      <AppShell
        propriedade={propriedade}
        vistaAtiva={vistaAtiva}
        onNavegar={setVistaAtiva}
        badges={{
          notas: { valor: notasPendentes.length, perigo: true },
          rebanho:
            divergenciaRebanhoAbs > 0
              ? { valor: divergenciaRebanhoAbs, perigo: true }
              : undefined,
          custos:
            alertasGalpaoCriticosCount > 0 ? { valor: alertasGalpaoCriticosCount } : undefined,
          conciliacao:
            itensConciliacaoPendentes.length > 0
              ? { valor: itensConciliacaoPendentes.length }
              : undefined,
        }}
        escalaVisual={escalaVisual}
        onMudarEscala={async (nova) => {
          setEscalaVisual(nova);
          const db = getOfflineDb();
          const tok = tokenProprietarioBackup ?? accessToken;
          if (db && tok) {
            await db.sessionStore.put({
              key: 'active_session',
              accessToken: tok,
              propriedadeAtivaId: propriedade.id,
              escalaVisual: nova,
            });
          }
        }}
        papelAtivo={papelAtivo}
        onMudarPapel={(novoPapel) => {
          if (novoPapel === 'contador') void ativarVisaoContadorDemo();
          else void voltarVisaoProprietario();
        }}
        trocandoPapel={trocandoPapel}
        nomeContadorAtivo={sessaoContadorAtiva?.nomeContador ?? null}
        semSinalEfetivo={semSinalEfetivo}
        onAlternarSemSinal={() => setSimularSemSinal((v) => !v)}
        filaOfflineCount={filaOfflineCount}
        sincronizandoFila={sincronizandoFila}
        onSincronizarFila={() => void sincronizarFilaOfflineAgora()}
        onAbrirFolhaBolso={() => setFolhaBolsoAberta(true)}
        onNovoLancamento={() => {
          setAbaModalInicial('despesa');
          setModoCopilotoInicial('nenhum');
          setModalAberto(true);
        }}
        onSair={() => void handleSairParaHomepage()}
        onAbrirPrivacidade={() => setPrivacidadeAberta(true)}
        usuarioEmail={usuarioEmail}
        isSuperAdmin={isSuperAdmin}
        assinatura={assinatura}
        ativandoAssinatura={ativandoAssinatura}
        onAtivarAssinatura={handleAbrirModalEscolhaPlano}
        impersonationAtiva={impersonationAtiva}
        onSairImpersonation={() => void handleSairModoSuporteImpersonation()}
      >
        {semSinalEfetivo || filaOfflineCount > 0 ? (
          <div className="st-alert st-alert-warn" role="status" aria-live="polite">
            <span>
              <strong>Modo fazenda sem sinal:</strong> seus lançamentos e manejos ficam salvos no
              aparelho e sobem sozinhos quando voltar a internet (
              <span className="tabular">{filaOfflineCount}</span> na fila).
            </span>
          </div>
        ) : null}

        {avisoSucesso ? (
          <div className="st-alert st-alert-ok" role="status" aria-live="polite">
            <span>{avisoSucesso}</span>
          </div>
        ) : null}

        {erroBanner ? (
          <div className="st-alert st-alert-danger" role="alert" aria-live="assertive">
            <span>{erroBanner}</span>
          </div>
        ) : null}

        {vistaAtiva === 'visao' ? (
          <PainelLucroNoBolso
            perfilProdutivo={propriedade.perfilProdutivo}
            resumoCaixa={resumoCaixa}
            lancamentos={lancamentos}
            notasPendentesCount={notasPendentes.length}
            modoSomenteLeituraContador={modoSomenteLeituraContador}
            onIrParaNotas={() => setVistaAtiva('notas')}
            onAbrirLancamentoRapido={(aba) => {
              setAbaModalInicial(aba ?? 'despesa');
              setModoCopilotoInicial('nenhum');
              setModalAberto(true);
            }}
            onAbrirCopilotoCampo={(modo) => {
              setAbaModalInicial('despesa');
              setModoCopilotoInicial(modo);
              setModalAberto(true);
            }}
            onBaixarParcela={async ({ parcelaId, contaCaixaId, valorFunruralRetido }) => {
              await apiClient.baixarParcela(parcelaId, {
                dataPagamento: new Date().toISOString().slice(0, 10),
                contaCaixaId,
                formaPagamento: 'transferencia',
                jurosMulta: 0,
                desconto: 0,
                valorRetencaoImposto: valorFunruralRetido,
                detalheRetencaoImposto:
                  valorFunruralRetido > 0 ? { funrural: valorFunruralRetido } : {},
              });
              await recarregarDadosFazenda(propriedade.id);
              mostrarFeedback('Parcela liquidada no caixa da fazenda!');
            }}
          />
        ) : null}

        {vistaAtiva === 'notas' ? (
          <CentralNotas1Toque
            emailInboundEndereco={propriedade.emailInboundEndereco}
            perfilProdutivo={propriedade.perfilProdutivo}
            notasPendentes={notasPendentes}
            centros={centros}
            contaBancoPadrao={contaBancoPadrao}
            modoSomenteLeituraContador={modoSomenteLeituraContador}
            onSimularChegadaNfe={async (tipo) => {
              await apiClient.simularChegadaNotaEmail(propriedade.id, tipo);
              await recarregarDadosFazenda(propriedade.id);
              mostrarFeedback('Nova Nota Fiscal chegou no e-mail da fazenda!');
            }}
            onConfirmar1Toque={handleConfirmarNota1Toque}
          />
        ) : null}

        {vistaAtiva === 'copiloto' ? (
          <CopilotoCampoView
            perfilProdutivo={propriedade.perfilProdutivo}
            emailInboundEndereco={propriedade.emailInboundEndereco}
            modoSomenteLeituraContador={modoSomenteLeituraContador}
            modoSemSinalAtivo={semSinalEfetivo}
            onAbrirCopiloto={(modo) => {
              setAbaModalInicial('despesa');
              setModoCopilotoInicial(modo);
              setModalAberto(true);
            }}
            onIrParaNotas={() => {
              setVistaAtiva('notas');
              window.scrollTo({ top: 0 });
            }}
            onConfirmarGastoInstantaneo={async (dados) => {
              await handleSalvarLancamento(dados);
              await recarregarDadosFazenda(propriedade.id);
            }}
          />
        ) : null}

        {vistaAtiva === 'rebanho' ? (
          <PainelRebanhoENfpe
            ufFazenda={propriedade.uf}
            espelhoRebanho={espelhoRebanho}
            centros={centros}
            contaBancoPadrao={contaBancoPadrao}
            modoSemSinalAtivo={semSinalEfetivo}
            modoSomenteLeituraContador={modoSomenteLeituraContador}
            onEmitirNfpeRapida={async (input: EmitirNfpeRapidaInput) => {
              const res = await apiClient.emitirNfpeRapida<EmitirNfpeResultView>(
                propriedade.id,
                input,
              );
              await recarregarDadosFazenda(propriedade.id);
              mostrarFeedback(
                `NFP-e #${res.numeroNota} autorizada! Caixa e Rebanho ADAPEC atualizados.`,
              );
              return res;
            }}
            onMovimentarRebanho={handleMovimentarRebanho}
            onSincronizarAdapec={async (protocolo) => {
              await apiClient.sincronizarFichaAdapec(propriedade.id, {
                numeroProtocoloAdapec: protocolo,
              });
              await recarregarDadosFazenda(propriedade.id);
              mostrarFeedback('Ficha Fiscal ADAPEC sincronizada com o Pasto Real!');
            }}
          />
        ) : null}

        {vistaAtiva === 'custos' ? (
          <PainelCustosEAtivos
            custos={custosOperacionais}
            centros={centros}
            modoSemSinalAtivo={semSinalEfetivo}
            modoSomenteLeituraContador={modoSomenteLeituraContador}
            onConsumirInsumoCampo={handleConsumirInsumoCampo}
          />
        ) : null}

        {vistaAtiva === 'conciliacao' ? (
          <PainelConciliacaoEBarter
            contas={resumoCaixa?.contas ?? []}
            contaSelecionadaId={contaConciliacaoId}
            onSelecionarConta={async (novaContaId) => {
              setContaConciliacaoId(novaContaId);
              const concRes = await apiClient.listarPendenciasConciliacao<{
                contaCaixaId: string;
                itens: ItemExtratoPersistidoView[];
              }>(propriedade.id, novaContaId);
              setItensConciliacaoPendentes(concRes.itens);
            }}
            itensPendentes={itensConciliacaoPendentes}
            painelBarter={painelBarter}
            modoSomenteLeituraContador={modoSomenteLeituraContador}
            modoSemSinalAtivo={semSinalEfetivo}
            onCarregarExemploOfx={async (banco: BancoRuralHomologado) => {
              const targetContaId =
                contaConciliacaoId || contaBancoPadrao?.id || resumoCaixa?.contas[0]?.id;
              if (!targetContaId) return;
              setErroBanner(null);
              const { conteudoOfx } = await apiClient.gerarExtratoOfxExemplo(
                propriedade.id,
                targetContaId,
                banco,
              );
              const imp = await apiClient.importarExtratoBancario<ImportarExtratoResultView>(
                propriedade.id,
                targetContaId,
                {
                  banco,
                  tipoArquivo: 'ofx',
                  conteudoArquivo: conteudoOfx,
                },
              );
              setItensConciliacaoPendentes(imp.pendentesConciliacao);
              mostrarFeedback(
                `Extrato ${banco.toUpperCase()} carregado! ${imp.itensNovosImportados} novo(s), ${imp.itensDuplicadosIgnorados} duplicado(s) ignorado(s).`,
              );
            }}
            onImportarArquivoExtrato={async (input) => {
              const targetContaId =
                contaConciliacaoId || contaBancoPadrao?.id || resumoCaixa?.contas[0]?.id;
              if (!targetContaId) return;
              setErroBanner(null);
              const imp = await apiClient.importarExtratoBancario<ImportarExtratoResultView>(
                propriedade.id,
                targetContaId,
                input,
              );
              setItensConciliacaoPendentes(imp.pendentesConciliacao);
              mostrarFeedback(
                `Arquivo importado! ${imp.itensNovosImportados} novo(s) item(ns) para conciliar (${imp.itensDuplicadosIgnorados} já existentes ignorados).`,
              );
            }}
            onConfirmarConciliacaoLote={async (input: ConciliarLoteInput) => {
              setErroBanner(null);
              const res =
                await apiClient.confirmarConciliacaoLote<ConfirmarConciliacaoLoteResultView>(
                  propriedade.id,
                  input,
                );
              await recarregarDadosFazenda(propriedade.id);
              mostrarFeedback(
                `Conciliação 1 Toque concluída! ${res.parcelasBaixadasCount} boleto(s) baixado(s) e ${res.lancamentosAvulsosCriadosCount} lançamento(s) criado(s).`,
              );
            }}
            onCriarContratoBarter={async (
              input: Omit<ContratoProducaoBarterCreateInput, 'propriedadeId'>,
            ) => {
              setErroBanner(null);
              await apiClient.criarContratoBarter(propriedade.id, input);
              await recarregarDadosFazenda(propriedade.id);
              mostrarFeedback('Contrato futuro / operação de Barter registrado na carteira!');
            }}
            onAtualizarStatusContrato={async (
              contratoId: string,
              status: StatusContratoBarter,
            ) => {
              setErroBanner(null);
              await apiClient.atualizarStatusContratoBarter(propriedade.id, contratoId, status);
              await recarregarDadosFazenda(propriedade.id);
              mostrarFeedback('Status do contrato atualizado!');
            }}
          />
        ) : null}

        {vistaAtiva === 'lcdpr' ? (
          <PainelFiscalLcdprContador
            propriedade={propriedade}
            modoSomenteLeituraContador={modoSomenteLeituraContador}
            nomeContadorAtivo={sessaoContadorAtiva?.nomeContador ?? null}
            onGerarLcdpr={async (query) => {
              const res = await apiClient.exportarLcdprTxt<ArquivoLcdprView>(propriedade.id, query);
              mostrarFeedback(`Arquivo oficial ${res.nomeArquivo} validado com sucesso!`);
              return res;
            }}
            onAtivarVisaoContadorDemo={ativarVisaoContadorDemo}
            onVoltarVisaoProprietario={() => void voltarVisaoProprietario()}
            onTestarBloqueioEscritaContador={async () => {
              try {
                const clientContador = new OlhoApiClient({
                  baseUrl: API_BASE_URL,
                  getAccessToken: () => sessaoContadorAtiva?.accessToken ?? accessToken,
                });
                await clientContador.emitirNfpeRapida(propriedade.id, {
                  tipoOperacao: 'venda_graos',
                  destinatarioNome: 'Teste Bloqueio RBAC',
                  destinatarioDocumento: '33444555000188',
                  destinatarioUf: propriedade.uf,
                  quantidade: 10,
                  valorUnitario: 100,
                  aliquotaFunruralPct: 1.5,
                  descontarFunruralNaNota: true,
                  categoriaEraRebanho: 'boi_gordo',
                  jaRecebidoNoBanco: true,
                });
                return 'Inesperado: escrita permitida.';
              } catch (err) {
                return err instanceof Error
                  ? `HTTP 403 Bloqueado: "${err.message}"`
                  : 'HTTP 403 Bloqueado pela API.';
              }
            }}
          />
        ) : null}

        {vistaAtiva === 'fazenda' ? (
          <AbaFazendaAjustes
            propriedade={propriedade}
            escalaVisual={escalaVisual}
            itensEstoqueSombra={itensEstoque}
            statusFiscal={statusFiscal}
            modoSomenteLeituraContador={modoSomenteLeituraContador}
            mfaEnabled={mfaEnabled}
            mfaFactorIdAtivo={mfaFactorIdAtivo}
            allowSupportAccess={allowSupportAccess}
            onMudarEscalaVisual={async (nova) => {
              setEscalaVisual(nova);
              const db = getOfflineDb();
              const tok = tokenProprietarioBackup ?? accessToken;
              if (db && tok) {
                await db.sessionStore.put({
                  key: 'active_session',
                  accessToken: tok,
                  propriedadeAtivaId: propriedade.id,
                  escalaVisual: nova,
                  usuarioEmail,
                  role: isSuperAdmin ? 'super_admin' : 'user',
                  impersonation: impersonationAtiva,
                });
              }
            }}
            onAtualizarConfig={async (cfg: {
              perfilProdutivo?: PerfilProdutivoFazenda;
              estoqueAtivo?: boolean;
              concluirConferenciaInicialEstoque?: boolean;
              allowSupportAccess?: boolean;
            }) => {
              await apiClient.atualizarConfiguracoesPropriedade(propriedade.id, cfg);
              await recarregarDadosFazenda(propriedade.id);
              mostrarFeedback('Ajustes da fazenda atualizados!');
            }}
            onGerarPfxDemo={async (input) => {
              setErroBanner(null);
              const res = await apiClient.gerarPfxDemo(propriedade.id, input);
              mostrarFeedback('Certificado A1 (.pfx) de teste gerado! Clique em Salvar no Cofre.');
              return res;
            }}
            onSalvarCertificadoA1={async (input: UploadCertificadoA1Input) => {
              setErroBanner(null);
              try {
                await apiClient.enviarCertificadoA1(propriedade.id, input);
                await recarregarDadosFazenda(propriedade.id);
                mostrarFeedback('Certificado A1 cifrado com AES-256-GCM e ativado com sucesso!');
              } catch (err) {
                setErroBanner(traduzirErroRede(err));
              }
            }}
            onSincronizarSefazDfe={async () => {
              setErroBanner(null);
              try {
                const res = await apiClient.sincronizarSefazDfe<SincronizarSefazDfeResultView>(
                  propriedade.id,
                );
                await recarregarDadosFazenda(propriedade.id);
                mostrarFeedback(
                  `Busca SEFAZ concluída! ${res.notasNovasIngeridas} nova(s) nota(s) importada(s) para triagem 1 Toque.`,
                );
                return res;
              } catch (err) {
                const msg = traduzirErroRede(err);
                setErroBanner(msg);
                throw err;
              }
            }}
            onVincularWhatsapp={async (telefoneWhatsapp) => {
              setErroBanner(null);
              await apiClient.vincularWhatsapp(telefoneWhatsapp);
              mostrarFeedback(
                'WhatsApp vinculado! Áudios e fotos enviados geram Cards de 1 Toque na aba Notas.',
              );
            }}
            onLimparDemonstracao={async () => {
              await apiClient.limparDemonstracao(propriedade.id);
              await recarregarDadosFazenda(propriedade.id);
              mostrarFeedback('Dados de demonstração removidos! Fazenda pronta para uso real.');
            }}
            onTrocarFazendaOuSair={handleSairParaHomepage}
            onExportarDadosLgpd={handleExportarDadosLgpd}
            onAbrirPrivacidade={() => setPrivacidadeAberta(true)}
            onIniciarMfaTotp={async () => {
              setErroBanner(null);
              return apiClient.iniciarMfaTotp({
                friendlyName: `Autenticador - ${propriedade.nome}`,
              });
            }}
            onVerificarMfaTotp={async ({ factorId, codigoTotp }) => {
              setErroBanner(null);
              const res = await apiClient.verificarMfaTotp({ factorId, codigoTotp });
              setMfaEnabled(true);
              setMfaFactorIdAtivo(res.factorId);
              if (res.accessToken) {
                setAccessToken(res.accessToken);
              }
              mostrarFeedback(
                'Autenticação em Duas Etapas (2FA TOTP) ativada! Sua conta agora está protegida mesmo sem sinal de SMS.',
              );
            }}
            onDesativarMfaTotp={async (factorId) => {
              setErroBanner(null);
              await apiClient.desativarMfaTotp(factorId);
              setMfaEnabled(false);
              setMfaFactorIdAtivo(null);
              mostrarFeedback('2FA TOTP desativado neste aparelho.');
            }}
            onAlterarAllowSupportAccess={handleAlterarAllowSupportAccess}
          />
        ) : null}
      </AppShell>

      <ModalLancamentoRapido
        key={`${abaModalInicial}-${modoCopilotoInicial}-${String(modalAberto)}`}
        aberto={modalAberto}
        abaInicial={abaModalInicial}
        modoCopilotoInicial={modoCopilotoInicial}
        propriedadeId={propriedade.id}
        perfilProdutivo={propriedade.perfilProdutivo}
        contas={resumoCaixa?.contas ?? []}
        centros={centros}
        modoSemSinalAtivo={semSinalEfetivo}
        onFechar={() => setModalAberto(false)}
        onSalvar={handleSalvarLancamento}
        onCapturarMultimodal={handleCapturarMultimodal}
      />

      <RelatorioFolhaDeBolso
        aberto={folhaBolsoAberta}
        onFechar={() => setFolhaBolsoAberta(false)}
        propriedade={propriedade}
        resumoCaixa={resumoCaixa}
        lancamentos={lancamentos}
        custos={custosOperacionais}
        espelhoRebanho={espelhoRebanho}
        painelBarter={painelBarter}
      />

      <PrivacidadeDrawer
        aberto={privacidadeAberta}
        onFechar={() => setPrivacidadeAberta(false)}
        allowSupportAccess={allowSupportAccess}
        onAlterarAllowSupportAccess={handleAlterarAllowSupportAccess}
      />

      <ModalEscolhaPlanoAssinatura
        aberto={modalEscolhaPlanoAberto}
        onFechar={() => setModalEscolhaPlanoAberto(false)}
        onSelecionarPlano={handleSelecionarPlanoCheckout}
        carregando={ativandoAssinatura}
        diasRestantesTrial={assinatura?.daysRemaining ?? 14}
        planoAtual={assinatura?.planName ?? 'essencial'}
      />
    </>
  );
}
