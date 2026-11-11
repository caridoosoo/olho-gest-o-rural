'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2,
  FileSpreadsheet,
  FileText,
  Landmark,
  LayoutDashboard,
  LogOut,
  Lock,
  Menu,
  Mic,
  MoreHorizontal,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  Tractor,
  X,
} from 'lucide-react';
import {
  GRUPOS_NAVEGACAO,
  localizarItemNavegacao,
  type VistaDashboard,
} from '../../lib/studio-content';
import type { PropriedadeView } from '../../lib/types';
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
  children: React.ReactNode;
}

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
  children,
}: AppShellProps) {
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  const modoLeitura = papelAtivo === 'contador';
  const atual = localizarItemNavegacao(vistaAtiva);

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
                {nomeContadorAtivo ? `Contador: ${nomeContadorAtivo}` : 'Contador (somente leitura)'}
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
