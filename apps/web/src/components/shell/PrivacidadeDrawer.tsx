'use client';

import React, { useState } from 'react';
import { Lock, Mail, ShieldCheck, X } from 'lucide-react';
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
  allowSupportAccess?: boolean;
  onAlterarAllowSupportAccess?: (permitir: boolean) => Promise<void> | void;
}

export function PrivacidadeDrawer({
  aberto,
  onFechar,
  allowSupportAccess = true,
  onAlterarAllowSupportAccess,
}: PrivacidadeDrawerProps) {
  const raizRef = useDialogA11y<HTMLDivElement>(aberto, onFechar);
  const [salvandoSuporte, setSalvandoSuporte] = useState(false);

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
          <section
            aria-labelledby="st-sec-suporte-lgpd"
            style={{
              padding: '1rem',
              background: 'var(--st-surface-warm)',
              border: '1.5px solid var(--st-border-strong)',
              borderRadius: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <ShieldCheck size={18} color="#1B5E20" aria-hidden="true" />
              <h3 id="st-sec-suporte-lgpd" style={{ margin: 0 }}>
                Controle de Acesso de Suporte Técnico (LGPD)
              </h3>
            </div>
            <p style={{ marginBottom: '0.75rem' }}>
              Você controla se a engenharia de suporte do OLHO pode visualizar temporariamente o
              painel da sua fazenda (sempre mediante justificativa gravada em log imutável{' '}
              <code>admin_audit_logs</code>). Quando desativado, o bloqueio é aplicado diretamente
              nas políticas RLS do banco de dados.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span
                className={`semaforo-badge ${
                  allowSupportAccess ? 'semaforo-sincronizado' : 'semaforo-divergente'
                }`}
              >
                <span>
                  {allowSupportAccess
                    ? 'Acesso de Suporte Remoto: Autorizado'
                    : 'Acesso de Suporte Remoto: Bloqueado pelo Titular'}
                </span>
              </span>

              {onAlterarAllowSupportAccess ? (
                <button
                  type="button"
                  disabled={salvandoSuporte}
                  onClick={async () => {
                    setSalvandoSuporte(true);
                    try {
                      await onAlterarAllowSupportAccess(!allowSupportAccess);
                    } finally {
                      setSalvandoSuporte(false);
                    }
                  }}
                  className={`st-btn st-btn-sm ${
                    allowSupportAccess ? 'st-btn-ghost' : 'st-btn-primary'
                  }`}
                >
                  <span>
                    {salvandoSuporte
                      ? 'Atualizando RLS...'
                      : allowSupportAccess
                        ? 'Revogar acesso de suporte'
                        : 'Liberar acesso de suporte'}
                  </span>
                </button>
              ) : null}
            </div>
          </section>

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
