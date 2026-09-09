import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, FileCheck, Lock, Map, Receipt, Sprout } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Acesso seguro | OLHO Gestão Rural',
  description: 'Acesse o OLHO Gestão Rural.',
};

const signals = [
  [Receipt, 'Entrada fiscal', 'Revise a origem antes de registrar.'],
  [FileCheck, 'Evidências', 'Acompanhe validade e pendências.'],
  [Map, 'Contexto espacial', 'Relacione localização e operação.'],
] as const;

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-[var(--olho-paper-100)] text-[var(--olho-ink-900)]">
      <div className="mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[minmax(460px,0.82fr)_1.18fr]">
        <main className="flex flex-col px-5 py-6 sm:px-10 sm:py-8 lg:px-16">
          <Link href="/" className="inline-flex w-fit items-center gap-2" aria-label="OLHO — gestão rural">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--olho-pine-900)] text-[var(--olho-paper-50)]">
              <Sprout className="h-4 w-4" />
            </span>
            <span className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold tracking-[-0.08em] text-[var(--olho-pine-900)]">
              OLHO
            </span>
            <span className="mb-3 h-1.5 w-1.5 rounded-full bg-[var(--olho-clay-600)]" />
          </Link>

          <div className="flex flex-1 items-center py-10 sm:py-14">
            <div className="auth-card w-full max-w-md rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-6 shadow-[var(--shadow-md)] sm:p-8">
              {children}
            </div>
          </div>

          <footer className="flex items-center gap-2 border-t border-[var(--olho-line)] pt-5 text-xs text-[var(--olho-ink-600)]">
            <Lock className="h-4 w-4 text-[var(--olho-pine-700)]" />
            Acesso protegido e separado por propriedade
          </footer>
        </main>

        <aside className="relative hidden overflow-hidden bg-[var(--olho-pine-900)] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
          <div className="pointer-events-none absolute inset-x-0 top-[42%] h-px bg-[var(--olho-sage-500)]/40" />
          <div className="relative">
            <p className="olho-kicker !text-[var(--olho-sage-200)]">Sua fazenda em dia</p>
            <h1 className="mt-5 max-w-xl font-[family-name:var(--font-fraunces)] text-5xl leading-[1.05] tracking-[-0.04em]">
              Envie o documento. A gente organiza.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-white/65">
              Situação da propriedade, documentos e valores em linguagem simples — no celular ou no computador.
            </p>
          </div>

          <div className="relative space-y-5">
            <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--olho-sage-200)]">
              <span className="h-2 w-2 rounded-full bg-[var(--olho-sage-200)]" />
              Contexto ativo
              <ArrowUpRight className="h-4 w-4" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {signals.map(([Icon, title, text]) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm">
                  <Icon className="h-5 w-5 text-[var(--olho-sage-200)]" />
                  <p className="mt-6 text-sm font-semibold">{title}</p>
                  <p className="mt-1 text-xs leading-5 text-white/55">{text}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-white/40">OLHO Gestão Rural · ferramenta orientada por evidências</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
