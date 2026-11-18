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
  Menu,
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
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  const modoLeituraAssinatura = Boolean(assinatura?.isReadOnly);
  const modoLeitura = papelAtivo === 'contador' || modoLeituraAssinatura;
  const atual = localizarItemNavegacao(vistaAtiva);

  const whatsappMensagem = `Olá! Preciso de suporte técnico no OLHO Gestão Rural.\nFazenda: ${propriedade.nome} (${propriedade.uf})\nE-mail da conta: ${usuarioEmail}`;
  const whatsappUrl = `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMensagem)}`;

  const fecharMenu = React.useCallback(() => setMenuMobileAberto(false), []);
  const sidebarRef = useDialogA11y<HTMLElement>(menuMobileAberto, fecharMenu);

  useEffect(() => {
    document.title = `${atual.rotulo} • ${propriedade.nome} • OLHO Gestão Rural`;
  }, [atual.rotulo, propriedade.nome]);

  function navegar(vista: VistaDashboard) {
    onNavegar(vista);
    setMenuMobileAberto(false);
    window.scrollTo({ top: 0 });
  }

  const perfilRotulo =
    propriedade.perfilProdutivo === 'pecuaria'
      ? 'Pecuária'
      : propriedade.perfilProdutivo === 'lavoura'
        ? 'Lavoura'
        : 'Misto/ILP';

  return (
    <div className="sh">
      {menuMobileAberto ? (
        <div className="sh-backdrop" onMouseDown={fecharMenu} aria-hidden="true" />
      ) : null}

      <aside
        id="sh-sidebar"
        ref={sidebarRef}
        className={`sh-side ${menuMobileAberto ? 'is-open' : ''}`}
        aria-label="Menu principal da fazenda"
        role={menuMobileAberto ? 'dialog' : undefined}
        aria-modal={menuMobileAberto ? true : undefined}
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
          <button
            type="button"
            className="st-icon-btn sh-fechar"
            onClick={fecharMenu}
            aria-label="Fechar menu"
          >
            <X size={20} aria-hidden="true" />
          </button>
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
          <button
            type="button"
            className="st-icon-btn sh-hamburguer"
            onClick={() => setMenuMobileAberto(true)}
            aria-expanded={menuMobileAberto}
            aria-controls="sh-sidebar"
            aria-label="Abrir menu"
          >
            <Menu size={22} aria-hidden="true" />
          </button>

          <div className="sh-titulo">
            <strong>{atual.rotulo}</strong>
            <nav className="sh-crumb" aria-label="Você está em">
              <ol>
                <li>
                  {propriedade.nome} ({propriedade.uf})
                </li>
                <li aria-current="page">{atual.grupo}</li>
              </ol>
            </nav>
          </div>

          <div className="sh-topo-acoes">
            {modoLeitura ? (
              <span className="sh-leitura">
                <Lock size={15} aria-hidden="true" />
                {modoLeituraAssinatura
                  ? 'Somente leitura (Trial expirado)'
                  : nomeContadorAtivo
                    ? `Contador: ${nomeContadorAtivo}`
                    : 'Contador (somente leitura)'}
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
              <span>
                {semSinalEfetivo ? 'Modo offline no pasto' : 'Online e sincronizado'}
                {filaOfflineCount > 0 ? ` • ${filaOfflineCount} na fila` : ''}
              </span>
            </button>

            {!semSinalEfetivo && filaOfflineCount > 0 && !modoLeitura ? (
              <button
                type="button"
                className="st-btn st-btn-ghost st-btn-sm"
                onClick={onSincronizarFila}
                disabled={sincronizandoFila}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>Sincronizar agora</span>
              </button>
            ) : null}

            <button type="button" className="st-btn st-btn-ghost st-btn-sm" onClick={onAbrirFolhaBolso}>
              <Printer size={16} aria-hidden="true" />
              <span className="sh-oculta-mobile">Folha de Bolso (A4)</span>
            </button>

            {!modoLeitura ? (
              <button type="button" className="st-btn st-btn-primary st-btn-sm" onClick={onNovoLancamento}>
                <Plus size={17} aria-hidden="true" />
                <span>Novo Lançamento</span>
              </button>
            ) : null}
          </div>
        </header>

        <main id="main-content" className="sh-conteudo">
          {children}
        </main>

        {/* BOTÃO FLUTUANTE DE SUPORTE TÉCNICO / WHATSAPP (ESTILO INSTRUMENTO DE CABINE) */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Falar com Suporte Técnico no WhatsApp para a fazenda ${propriedade.nome}`}
          className="no-print"
          style={{
            position: 'fixed',
            right: '1.25rem',
            bottom: '5.25rem',
            zIndex: 45,
            minHeight: '52px',
            padding: '0.65rem 1rem',
            background: '#161A16',
            color: '#FFFFFF',
            border: '2px solid #1B5E20',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(22, 26, 22, 0.24)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.55rem',
            textDecoration: 'none',
            fontWeight: 700,
            fontSize: '0.84rem',
          }}
        >
          <MessageCircle size={19} color="#34D399" aria-hidden="true" />
          <span>Suporte Técnico • WhatsApp</span>
        </a>
      </div>

      <nav className="sh-bottom" aria-label="Atalhos">
        {(
          [
            { id: 'visao', rotulo: 'Caixa' },
            { id: 'notas', rotulo: 'Notas' },
            { id: 'rebanho', rotulo: 'Rebanho' },
            { id: 'conciliacao', rotulo: 'Banco' },
          ] as Array<{ id: VistaDashboard; rotulo: string }>
        ).map((item) => {
          const badge = badges[item.id];
          const ativo = vistaAtiva === item.id;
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
        <button type="button" onClick={() => setMenuMobileAberto(true)}>
          <MoreHorizontal size={19} aria-hidden="true" />
          <span>Mais</span>
        </button>
      </nav>
    </div>
  );
}
