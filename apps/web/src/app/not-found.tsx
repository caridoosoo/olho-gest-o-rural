import Link from 'next/link';
import { LogoOlho } from '../components/brand/LogoOlho';

export default function PaginaNaoEncontrada() {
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
        aria-labelledby="not-found-title"
        style={{
          maxWidth: '520px',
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

        <p
          className="tabular"
          style={{
            margin: 0,
            fontSize: '0.78rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--st-brand)',
          }}
        >
          Erro 404 • Caminho não encontrado
        </p>

        <h1 id="not-found-title" style={{ margin: 0, fontSize: '1.65rem', lineHeight: 1.2 }}>
          Esta porteira ou endereço não existe
        </h1>

        <p style={{ margin: 0, color: 'var(--st-ink-body)', lineHeight: 1.55 }}>
          O endereço que você tentou abrir foi movido ou digitado incorretamente. Seus lançamentos de
          caixa, notas fiscais e rebanho continuam salvos e protegidos.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
          <Link href="/" className="ld-btn-nav-solid" style={{ textDecoration: 'none' }}>
            Voltar ao painel da fazenda
          </Link>
        </div>
      </section>
    </main>
  );
}
