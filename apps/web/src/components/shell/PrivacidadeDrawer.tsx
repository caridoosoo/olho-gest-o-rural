'use client';

import React from 'react';
import { Lock, Mail, X } from 'lucide-react';
import {
  CANAL_PRIVACIDADE_EMAIL,
  SECOES_TRANSPARENCIA,
  SUBOPERADORES,
  VERSAO_TERMOS,
} from '../../lib/studio-content';
import { useDialogA11y } from './useDialogA11y';

interface PrivacidadeDrawerProps {
  aberto: boolean;
  onFechar: () => void;
}

export function PrivacidadeDrawer({ aberto, onFechar }: PrivacidadeDrawerProps) {
  const raizRef = useDialogA11y<HTMLDivElement>(aberto, onFechar);

  if (!aberto) return null;

  return (
    <div className="st-drawer-backdrop no-print" onMouseDown={onFechar}>
      <div
        ref={raizRef}
        className="st-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="st-privacidade-titulo"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="st-drawer-head">
          <div>
            <h2 id="st-privacidade-titulo">Transparência, Termos &amp; Privacidade</h2>
            <p>
              Lei Geral de Proteção de Dados (LGPD) em linguagem de fazenda. Versão{' '}
              <span className="tabular">{VERSAO_TERMOS}</span>.
            </p>
          </div>
          <button type="button" className="st-icon-btn" onClick={onFechar} aria-label="Fechar">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="st-drawer-body">
          {SECOES_TRANSPARENCIA.map((secao) => (
            <section key={secao.id} aria-labelledby={`st-sec-${secao.id}`}>
              <h3 id={`st-sec-${secao.id}`}>{secao.titulo}</h3>
              {secao.paragrafos.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </section>
          ))}

          <section aria-labelledby="st-sec-subop">
            <h3 id="st-sec-subop">Suboperadores técnicos</h3>
            <p>Empresas que processam dados em nosso nome, e só para a função descrita:</p>
            <ul className="st-subop-list">
              {SUBOPERADORES.map((s) => (
                <li key={s.nome}>
                  <strong>{s.nome}</strong>
                  <span>{s.funcao}</span>
                  <small>{s.condicao}</small>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <footer className="st-drawer-foot">
          <a className="st-btn st-btn-ghost" href={`mailto:${CANAL_PRIVACIDADE_EMAIL}`}>
            <Mail size={18} aria-hidden="true" />
            <span>{CANAL_PRIVACIDADE_EMAIL}</span>
          </a>
          <button type="button" className="st-btn st-btn-primary" onClick={onFechar}>
            <Lock size={18} aria-hidden="true" />
            <span>Entendi</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
