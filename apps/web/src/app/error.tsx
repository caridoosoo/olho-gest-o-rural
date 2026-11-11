'use client';

import React from 'react';
import { LogoOlho } from '../components/brand/LogoOlho';

export default function ErroInesperadoBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main-content"
      className="ld"
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: '2rem 1.25rem',
      }}
    >
      <section
        className="st-card"
        role="alert"
        aria-live="assertive"
        aria-labelledby="erro-boundary-titulo"
        style={{
          maxWidth: '540px',
          width: '100%',
          padding: '2.25rem',
          display: 'grid',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <LogoOlho tamanho={36} />
          <div style={{ display: 'grid', lineHeight: 1.1 }}>
            <strong style={{ fontSize: '1.15rem', letterSpacing: '-0.02em' }}>OLHO</strong>
            <span style={{ fontSize: '0.78rem', color: 'var(--st-ink-soft)' }}>Gestão Rural</span>
          </div>
        </div>

        <h1 id="erro-boundary-titulo" style={{ margin: 0, fontSize: '1.5rem', lineHeight: 1.25 }}>
          Houve um contratempo ao exibir esta tela
        </h1>

        <p style={{ margin: 0, color: 'var(--st-ink-body)', lineHeight: 1.55 }}>
          Nenhum lançamento do caixa ou da fila offline foi perdido. Você pode recarregar esta vista
          ou voltar para a página inicial.
        </p>

        {error?.message ? (
          <p
            className="tabular"
            style={{
              margin: 0,
              padding: '0.65rem 0.85rem',
              borderRadius: '8px',
              background: 'var(--st-bg-subtle)',
              fontSize: '0.82rem',
              color: 'var(--st-ink-soft)',
            }}
          >
            Detalhe técnico: {error.message}
          </p>
        ) : null}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
          <button type="button" onClick={() => reset()} className="ld-btn-nav-solid">
            Tentar novamente
          </button>
          <a href="/" className="ld-btn-nav-outline" style={{ textDecoration: 'none' }}>
            Voltar ao início
          </a>
        </div>
      </section>
    </main>
  );
}
