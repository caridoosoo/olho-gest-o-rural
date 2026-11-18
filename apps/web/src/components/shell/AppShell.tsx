'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Landmark,
  LayoutDashboard,
  LogOut,
  Lock,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Tractor,
  X,
} from 'lucide-react';
import {
  GRUPOS_NAVEGACAO,
  localizarItemNavegacao,
  type VistaDashboard,
} from '../../lib/studio-content';
import type {
  ImpersonationBannerStateView,
  PropriedadeView,
  SubscriptionView,
} from '../../lib/types';
import { LogoOlho } from '../brand/LogoOlho';
import { useDialogA11y } from './useDialogA11y';

export type EscalaVisual = 'normal' | 'grande' | 'extra_grande';
export type PapelDev = 'proprietario' | 'contador';

const ICONES: Record<VistaDashboard, React.ReactNode> = {
  visao: <LayoutDashboard size={19} aria-hidden="true" />,
  notas: <FileText size={19} aria-hidden="true" />,
  copiloto: <Mic size={19} aria-hidden="true" />,
  rebanho: <ShieldCheck size={19} aria-hidden="true" />,
  custos: <Tractor size={19} aria-hidden="true" />,
  conciliacao: <Landmark size={19} aria-hidden="true" />,
  lcdpr: <FileSpreadsheet size={19} aria-hidden="true" />,
  fazenda: <Settings size={19} aria-hidden="true" />,
};

const ESCALAS: Array<{ id: EscalaVisual; rotulo: string }> = [
  { id: 'normal', rotulo: 'Normal' },
  { id: 'grande', rotulo: 'Grande' },
  { id: 'extra_grande', rotulo: 'Sol Forte' },
];

interface AppShellProps {
  propriedade: PropriedadeView;
  vistaAtiva: VistaDashboard;
  onNavegar: (vista: VistaDashboard) => void;
  badges: Partial<Record<VistaDashboard, { valor: number; perigo?: boolean }>>;
  escalaVisual: EscalaVisual;
  onMudarEscala: (escala: EscalaVisual) => void;
  papelAtivo: PapelDev;
  onMudarPapel: (papel: PapelDev) => void;
  trocandoPapel: boolean;
  nomeContadorAtivo: string | null;
  semSinalEfetivo: boolean;
  onAlternarSemSinal: () => void;
  filaOfflineCount: number;
  sincronizandoFila: boolean;
  onSincronizarFila: () => void;
  onAbrirFolhaBolso: () => void;
  onNovoLancamento: () => void;
  onSair: () => void;
  onAbrirPrivacidade: () => void;
  usuarioEmail?: string;
  isSuperAdmin?: boolean;
  assinatura?: SubscriptionView | null;
  ativandoAssinatura?: boolean;
  onAtivarAssinatura?: () => void;
  impersonationAtiva?: ImpersonationBannerStateView | null;
  onSairImpersonation?: () => void;
  children: React.ReactNode;
}

function normalizarWhatsappSuporte(raw: string | undefined): string {
  const digitos = (raw ?? '5563992019806').replace(/\D/g, '') || '5563992019806';
  if ((digitos.length === 10 || digitos.length === 11) && !digitos.startsWith('55')) {
    return `55${digitos}`;
  }
  return digitos;
}

const SUPPORT_WHATSAPP_NUMBER = normalizarWhatsappSuporte(
  process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP,
);

export function AppShell({
  propriedade,
  vistaAtiva,
  onNavegar,
  badges,
  escalaVisual,
  onMudarEscala,
  papelAtivo,
  onMudarPapel,
  trocandoPapel,
  nomeContadorAtivo,
  semSinalEfetivo,
  onAlternarSemSinal,
  filaOfflineCount,
  sincronizandoFila,
  onSincronizarFila,
  onAbrirFolhaBolso,
  onNovoLancamento,
  onSair,
  onAbrirPrivacidade,
  usuarioEmail = 'produtor@olho.agro',
  isSuperAdmin = false,
  assinatura = null,
  ativandoAssinatura = false,
  onAtivarAssinatura,
  impersonationAtiva = null,
  onSairImpersonation,
  children,
}: AppShellProps) {
  const [maisSheetAberto, setMaisSheetAberto] = useState(false);
  const modoLeituraAssinatura = Boolean(assinatura?.isReadOnly);
  const modoLeitura = papelAtivo === 'contador' || modoLeituraAssinatura;
  const atual = localizarItemNavegacao(vistaAtiva);

  const whatsappMensagem = `Olá! Preciso de suporte técnico no OLHO Gestão Rural.\nFazenda: ${propriedade.nome} (${propriedade.uf})\nE-mail da conta: ${usuarioEmail}`;
  const whatsappUrl = `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMensagem)}`;

  const fecharSheetMais = React.useCallback(() => setMaisSheetAberto(false), []);
  const sheetMaisRef = useDialogA11y<HTMLDivElement>(maisSheetAberto, fecharSheetMais);

  useEffect(() => {
    document.title = `${atual.rotulo} • ${propriedade.nome} • OLHO Gestão Rural`;
  }, [atual.rotulo, propriedade.nome]);

  function navegar(vista: VistaDashboard) {
    onNavegar(vista);
    setMaisSheetAberto(false);
    window.scrollTo({ top: 0 });
  }

  const ROTAS_SECUNDARIAS_MAIS: Array<{
    id: VistaDashboard;
    rotulo: string;
    subtitulo: string;
  }> = [
    {
      id: 'copiloto',
      rotulo: 'Áudio & Foto',
      subtitulo: 'Falar gasto no pasto ou fotografar recibo',
    },
    {
      id: 'custos',
      rotulo: 'Custos & Tratores',
      subtitulo: 'R$/@, R$/ha, galpão e horímetro de máquinas',
    },
    {
      id: 'lcdpr',
      rotulo: 'Contador & LCDPR',
      subtitulo: 'Acesso do contador e arquivo oficial da Receita',
    },
    {
      id: 'fazenda',
      rotulo: 'Fazenda & Privacidade',
      subtitulo: 'Certificado A1 SEFAZ, 2FA TOTP e cadastro',
    },
  ];

  const rotaSecundariaAtiva = ROTAS_SECUNDARIAS_MAIS.some((r) => r.id === vistaAtiva);
  const badgeMaisTotal = ROTAS_SECUNDARIAS_MAIS.reduce(
    (acc, r) => acc + (badges[r.id]?.valor ?? 0),
    0,
  );

  const perfilRotulo =
    propriedade.perfilProdutivo === 'pecuaria'
      ? 'Pecuária'
      : propriedade.perfilProdutivo === 'lavoura'
        ? 'Lavoura'
        : 'Misto/ILP';

  return (
    <div className="sh">
      <aside
        id="sh-sidebar"
        className="sh-side"
        aria-label="Menu principal da fazenda"
      >
        <div className="sh-side-topo">
          <div className="ld-brand ld-brand-escura">
            <LogoOlho
              tamanho={30}
              corPrimaria="#34D399"
              corTraco="#0B2117"
              corIris="#10B981"
            />
            <span className="ld-brand-texto">
              <strong>OLHO</strong>
              <small>Gestão Rural</small>
            </span>
          </div>
        </div>

        <div className="sh-prop">
          <div className="sh-prop-nome">
            <Building2 size={17} aria-hidden="true" />
            <strong>{propriedade.nome}</strong>
          </div>
          <span className="sh-prop-meta">
            ({propriedade.municipio ? `${propriedade.municipio} - ${propriedade.uf}` : propriedade.uf}{' '}
            • {perfilRotulo})
          </span>
          {propriedade.modeloDemonstracao ? (
            <span className="sh-modelo">FAZENDA MODELO</span>
          ) : null}
        </div>

        <nav className="sh-nav" aria-label="Seções">
          {GRUPOS_NAVEGACAO.map((grupo) => (
            <div key={grupo.titulo} className="sh-grupo">
              <p className="sh-grupo-titulo" id={`grp-${grupo.titulo}`}>
                {grupo.titulo}
              </p>
              <ul aria-labelledby={`grp-${grupo.titulo}`}>
                {grupo.itens.map((item) => {
                  const badge = badges[item.id];
                  const ativo = vistaAtiva === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`sh-item ${ativo ? 'is-active' : ''}`}
                        aria-current={ativo ? 'page' : undefined}
                        onClick={() => navegar(item.id)}
                      >
                        {ICONES[item.id]}
                        <span>{item.rotulo}</span>
                        {badge && badge.valor > 0 ? (
                          <span
                            className={`sh-badge ${badge.perigo ? 'sh-badge-perigo' : ''}`}
                            aria-label={`${badge.valor} pendente(s)`}
                          >
                            {badge.valor}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="sh-side-pe">
          <div role="group" aria-label="Escala visual" className="sh-segmento-bloco">
            <span className="sh-segmento-label">Escala solar</span>
            <div className="sh-segmento">
              {ESCALAS.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  aria-pressed={escalaVisual === e.id}
                  className={escalaVisual === e.id ? 'is-active' : ''}
                  onClick={() => onMudarEscala(e.id)}
                >
                  {e.rotulo}
                </button>
              ))}
            </div>
          </div>

          <div role="group" aria-label="Papel de teste" className="sh-segmento-bloco">
            <span className="sh-segmento-label">Papel (teste)</span>
            <div className="sh-segmento">
              <button
                type="button"
                aria-pressed={papelAtivo === 'proprietario'}
                className={papelAtivo === 'proprietario' ? 'is-active' : ''}
                disabled={trocandoPapel}
                onClick={() => onMudarPapel('proprietario')}
              >
                Proprietário
              </button>
              <button
                type="button"
                disabled
                title="O papel Gerente chega junto com o convite de equipe na API."
              >
                Gerente
              </button>
              <button
                type="button"
                aria-pressed={papelAtivo === 'contador'}
                className={papelAtivo === 'contador' ? 'is-active' : ''}
                disabled={trocandoPapel}
                onClick={() => onMudarPapel('contador')}
              >
                Contador
              </button>
            </div>
          </div>

          <div className="sh-pe-acoes">
            {isSuperAdmin ? (
              <Link href="/admin" className="sh-link-claro" style={{ textDecoration: 'none' }}>
                <ShieldAlert size={16} aria-hidden="true" />
                <span>Painel Conta Mestre (/admin)</span>
              </Link>
            ) : null}
            <button type="button" className="sh-link-claro" onClick={onAbrirPrivacidade}>
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Privacidade (LGPD)</span>
            </button>
            <button type="button" className="sh-sair" onClick={onSair}>
              <LogOut size={17} aria-hidden="true" />
              <span>Sair p/ Página Inicial</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="sh-coluna">
        {/* BANNER FIXO DE IMPERSONATION (MODO SUPORTE ATIVO — SUPER ADMIN) */}
        {impersonationAtiva ? (
          <div
            role="region"
            aria-label="Modo suporte ativo"
            className="no-print"
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 60,
              background: '#B45309',
              color: '#FFFFFF',
              padding: '0.6rem 1.25rem',
              borderBottom: '2px solid #78350F',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap',
              fontWeight: 700,
              fontSize: '0.88rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <ShieldAlert size={18} aria-hidden="true" />
              <span>
                MODO SUPORTE ATIVO — Visualizando conta de{' '}
                <strong>{impersonationAtiva.nomeFazenda}</strong> ({impersonationAtiva.nomeProdutor})
              </span>
            </div>
            {onSairImpersonation ? (
              <button
                type="button"
                onClick={onSairImpersonation}
                style={{
                  minHeight: '38px',
                  padding: '0.35rem 0.85rem',
                  background: '#161A16',
                  color: '#FFFFFF',
                  border: '1.5px solid #FFFFFF',
                  borderRadius: '6px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Sair do Modo Suporte
              </button>
            ) : null}
          </div>
        ) : null}

        {/* BARRA DISCRETA DE TRIAL DE 14 DIAS OU ALERTA DE CONTA SOMENTE LEITURA */}
        {assinatura && assinatura.status !== 'active' ? (
          <div
            role="status"
            aria-live="polite"
            className="no-print"
            style={{
              background: assinatura.isReadOnly ? '#FEE2E2' : '#FEF3C7',
              color: assinatura.isReadOnly ? '#991B1B' : '#78350F',
              borderBottom: `1.5px solid ${assinatura.isReadOnly ? '#F87171' : '#F59E0B'}`,
              padding: '0.55rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.85rem',
              flexWrap: 'wrap',
              fontSize: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {assinatura.isReadOnly ? (
                <Lock size={16} aria-hidden="true" />
              ) : (
                <CreditCard size={16} aria-hidden="true" />
              )}
              {assinatura.isReadOnly ? (
                <span>
                  <strong>Período de teste de 14 dias encerrado (Modo Somente Leitura):</strong>{' '}
                  seus dados continuam salvos para consulta e exportação. Ative a assinatura para
                  voltar a lançar.
                </span>
              ) : (
                <span>
                  <strong>Período de avaliação gratuita (14 dias):</strong> restam{' '}
                  <strong className="tabular">{assinatura.daysRemaining}</strong> dia(s) com todos
                  os módulos liberados.
                </span>
              )}
            </div>

            {onAtivarAssinatura ? (
              <button
                type="button"
                disabled={ativandoAssinatura}
                onClick={onAtivarAssinatura}
                className="st-btn st-btn-primary st-btn-sm"
                style={{
                  minHeight: '38px',
                  background: assinatura.isReadOnly ? '#B91C1C' : '#1B5E20',
                  color: '#FFFFFF',
                }}
              >
                <CreditCard size={15} aria-hidden="true" />
                <span>
                  {ativandoAssinatura
                    ? 'Abrindo Mercado Pago...'
                    : 'Ativar Assinatura (Mercado Pago)'}
                </span>
              </button>
            ) : null}
          </div>
        ) : null}

        <header className="sh-topo">
          <div className="sh-titulo">
            <strong>{atual.rotulo}</strong>
            <nav className="sh-crumb" aria-label="Você está em">
              <ol>
                <li>
                  {propriedade.nome} ({propriedade.uf})
                </li>
                <li aria-current="page" className="sh-crumb-grupo-desktop">
                  {atual.grupo}
                </li>
              </ol>
            </nav>
          </div>

          <div className="sh-topo-acoes">
            {modoLeitura ? (
              <span className="sh-leitura">
                <Lock size={14} aria-hidden="true" />
                <span className="sh-oculta-mobile">
                  {modoLeituraAssinatura
                    ? 'Somente leitura (Trial expirado)'
                    : nomeContadorAtivo
                      ? `Contador: ${nomeContadorAtivo}`
                      : 'Contador (somente leitura)'}
                </span>
                <span className="sh-somente-mobile">Leitura</span>
              </span>
            ) : null}

            <button
              type="button"
              className={`sh-status ${semSinalEfetivo ? 'is-offline' : ''}`}
              aria-pressed={semSinalEfetivo}
              onClick={onAlternarSemSinal}
              title="Clique para simular o uso no pasto, sem internet"
            >
              <span
                className={`st-dot ${semSinalEfetivo ? 'st-dot-warn' : 'st-dot-ok'}`}
                aria-hidden="true"
              />
              <span className="sh-status-texto-desktop">
                {semSinalEfetivo ? 'Modo offline no pasto' : 'Online e sincronizado'}
                {filaOfflineCount > 0 ? ` • ${filaOfflineCount} na fila` : ''}
              </span>
              <span className="sh-status-texto-mobile">
                {semSinalEfetivo ? 'Offline' : 'Online'}
                {filaOfflineCount > 0 ? ` (${filaOfflineCount})` : ''}
              </span>
            </button>

            {!semSinalEfetivo && filaOfflineCount > 0 && !modoLeitura ? (
              <button
                type="button"
                className="st-btn st-btn-ghost st-btn-sm sh-btn-sync-topo"
                onClick={onSincronizarFila}
                disabled={sincronizandoFila}
                aria-label="Sincronizar agora"
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span className="sh-oculta-mobile">Sincronizar agora</span>
              </button>
            ) : null}

            <button
              type="button"
              className="st-btn st-btn-ghost st-btn-sm sh-oculta-mobile"
              onClick={onAbrirFolhaBolso}
            >
              <Printer size={16} aria-hidden="true" />
              <span>Folha de Bolso (A4)</span>
            </button>

            {!modoLeitura ? (
              <button
                type="button"
                className="st-btn st-btn-primary st-btn-sm sh-oculta-mobile"
                onClick={onNovoLancamento}
              >
                <Plus size={17} aria-hidden="true" />
                <span>Novo Lançamento</span>
              </button>
            ) : null}
          </div>
        </header>

        <main id="main-content" className="sh-conteudo">
          {children}
        </main>

        {/* BOTÃO FLUTUANTE DE SUPORTE TÉCNICO / WHATSAPP (DESKTOP & MOBILE COMPACTO) */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Falar com Suporte Técnico no WhatsApp para a fazenda ${propriedade.nome}`}
          className="no-print sh-whatsapp-fab"
        >
          <MessageCircle size={19} color="#34D399" aria-hidden="true" />
          <span className="sh-whatsapp-fab-texto">Suporte Técnico • WhatsApp</span>
        </a>

        {/* CTA FLUTUANTE "+ NOVO LANÇAMENTO" NO MOBILE (< 860px) */}
        {!modoLeitura ? (
          <button
            type="button"
            onClick={onNovoLancamento}
            className="no-print sh-fab-lancamento"
            aria-label="Novo Lançamento"
          >
            <Plus size={20} aria-hidden="true" />
            <span>Novo Lançamento</span>
          </button>
        ) : null}
      </div>

      {/* BOTTOM TAB BAR FIXA NO MOBILE (4 ROTAS PRINCIPAIS + BOTÃO "MAIS") */}
      <nav className="sh-bottom no-print" aria-label="Navegação principal mobile">
        {(
          [
            { id: 'visao', rotulo: 'Caixa' },
            { id: 'notas', rotulo: 'Notas' },
            { id: 'rebanho', rotulo: 'Rebanho' },
            { id: 'conciliacao', rotulo: 'Banco' },
          ] as Array<{ id: VistaDashboard; rotulo: string }>
        ).map((item) => {
          const badge = badges[item.id];
          const ativo = vistaAtiva === item.id && !maisSheetAberto;
          return (
            <button
              key={item.id}
              type="button"
              className={ativo ? 'is-active' : ''}
              aria-current={ativo ? 'page' : undefined}
              onClick={() => navegar(item.id)}
            >
              {badge && badge.valor > 0 ? (
                <span className={`sh-badge ${badge.perigo ? 'sh-badge-perigo' : ''}`}>
                  {badge.valor}
                </span>
              ) : null}
              {ICONES[item.id]}
              <span>{item.rotulo}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={maisSheetAberto || rotaSecundariaAtiva ? 'is-active' : ''}
          aria-expanded={maisSheetAberto}
          aria-controls="sh-bottom-sheet-mais"
          onClick={() => setMaisSheetAberto((prev) => !prev)}
        >
          {badgeMaisTotal > 0 ? <span className="sh-badge">{badgeMaisTotal}</span> : null}
          <MoreHorizontal size={19} aria-hidden="true" />
          <span>Mais</span>
        </button>
      </nav>

      {/* BOTTOM SHEET NATIVO "MAIS" (ROTAS SECUNDÁRIAS, ESCALA SOLAR, PAPEL E SAIR) */}
      {maisSheetAberto ? (
        <div
          className="sh-sheet-backdrop no-print"
          onClick={fecharSheetMais}
          aria-hidden="true"
        />
      ) : null}

      <div
        id="sh-bottom-sheet-mais"
        ref={sheetMaisRef}
        role="dialog"
        aria-modal="true"
        aria-label="Mais módulos e configurações da fazenda"
        aria-hidden={!maisSheetAberto}
        className={`sh-bottom-sheet no-print ${maisSheetAberto ? 'is-open' : ''}`}
      >
        <div className="sh-bottom-sheet-handle-bar drag-handle" onClick={fecharSheetMais}>
          <span className="sh-bottom-sheet-pill" aria-hidden="true" />
        </div>

        <div className="sh-bottom-sheet-header">
          <div className="sh-bottom-sheet-prop">
            <div className="sh-bottom-sheet-prop-titulo">
              <Building2 size={18} aria-hidden="true" />
              <strong>{propriedade.nome}</strong>
              {propriedade.modeloDemonstracao ? (
                <span className="sh-modelo">FAZENDA MODELO</span>
              ) : null}
            </div>
            <span className="sh-bottom-sheet-prop-meta">
              {propriedade.municipio
                ? `${propriedade.municipio} - ${propriedade.uf}`
                : propriedade.uf}{' '}
              • {perfilRotulo}
            </span>
          </div>
          <button
            type="button"
            className="st-icon-btn sh-bottom-sheet-fechar"
            onClick={fecharSheetMais}
            aria-label="Fechar menu Mais"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="sh-bottom-sheet-body">
          <div className="sh-sheet-secao">
            <p className="sh-sheet-secao-titulo">Módulos Operacionais &amp; Fiscais</p>
            <div className="sh-sheet-lista">
              {ROTAS_SECUNDARIAS_MAIS.map((item) => {
                const badge = badges[item.id];
                const ativo = vistaAtiva === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`sh-sheet-item ${ativo ? 'is-active' : ''}`}
                    aria-current={ativo ? 'page' : undefined}
                    onClick={() => navegar(item.id)}
                  >
                    <span className="sh-sheet-item-icone">{ICONES[item.id]}</span>
                    <span className="sh-sheet-item-copy">
                      <strong>{item.rotulo}</strong>
                      <small>{item.subtitulo}</small>
                    </span>
                    {badge && badge.valor > 0 ? (
                      <span className={`sh-badge ${badge.perigo ? 'sh-badge-perigo' : ''}`}>
                        {badge.valor}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              <button
                type="button"
                className="sh-sheet-item"
                onClick={() => {
                  fecharSheetMais();
                  onAbrirFolhaBolso();
                }}
              >
                <span className="sh-sheet-item-icone">
                  <Printer size={19} aria-hidden="true" />
                </span>
                <span className="sh-sheet-item-copy">
                  <strong>Folha de Bolso (A4)</strong>
                  <small>Resumo impresso ou PDF da operação da fazenda</small>
                </span>
              </button>
            </div>
          </div>

          <div className="sh-sheet-secao">
            <div role="group" aria-label="Escala visual" className="sh-segmento-bloco">
              <span className="sh-segmento-label">Escala solar (leitura no campo)</span>
              <div className="sh-segmento">
                {ESCALAS.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    aria-pressed={escalaVisual === e.id}
                    className={escalaVisual === e.id ? 'is-active' : ''}
                    onClick={() => onMudarEscala(e.id)}
                  >
                    {e.rotulo}
                  </button>
                ))}
              </div>
            </div>

            <div role="group" aria-label="Papel de teste" className="sh-segmento-bloco">
              <span className="sh-segmento-label">Papel (teste)</span>
              <div className="sh-segmento">
                <button
                  type="button"
                  aria-pressed={papelAtivo === 'proprietario'}
                  className={papelAtivo === 'proprietario' ? 'is-active' : ''}
                  disabled={trocandoPapel}
                  onClick={() => onMudarPapel('proprietario')}
                >
                  Proprietário
                </button>
                <button
                  type="button"
                  disabled
                  title="O papel Gerente chega junto com o convite de equipe na API."
                >
                  Gerente
                </button>
                <button
                  type="button"
                  aria-pressed={papelAtivo === 'contador'}
                  className={papelAtivo === 'contador' ? 'is-active' : ''}
                  disabled={trocandoPapel}
                  onClick={() => onMudarPapel('contador')}
                >
                  Contador
                </button>
              </div>
            </div>
          </div>

          <div className="sh-sheet-acoes-pe">
            {isSuperAdmin ? (
              <Link
                href="/admin"
                className="sh-link-claro"
                style={{ textDecoration: 'none' }}
                onClick={fecharSheetMais}
              >
                <ShieldAlert size={17} aria-hidden="true" />
                <span>Painel Conta Mestre (/admin)</span>
              </Link>
            ) : null}
            <button
              type="button"
              className="sh-link-claro"
              onClick={() => {
                fecharSheetMais();
                onAbrirPrivacidade();
              }}
            >
              <ShieldCheck size={17} aria-hidden="true" />
              <span>Privacidade e Dados (LGPD)</span>
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sh-link-claro"
              style={{ textDecoration: 'none' }}
              onClick={fecharSheetMais}
            >
              <MessageCircle size={17} color="#34D399" aria-hidden="true" />
              <span>Suporte Técnico • WhatsApp</span>
            </a>
            <button
              type="button"
              className="sh-sair"
              onClick={() => {
                fecharSheetMais();
                onSair();
              }}
            >
              <LogOut size={17} aria-hidden="true" />
              <span>Sair p/ Página Inicial</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
