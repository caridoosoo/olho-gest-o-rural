import { Inbox, LayoutDashboard, Sprout } from 'lucide-react';

const STEPS = [
  {
    Icon: Inbox,
    title: 'Você envia o documento',
    text: 'Foto, XML, planilha ou e-mail da fazenda. Sem formulário complicado.',
  },
  {
    Icon: LayoutDashboard,
    title: 'O OLHO organiza',
    text: 'Cada arquivo vira registro com origem, data e valor — e o que for dúvida volta para você conferir.',
  },
  {
    Icon: Sprout,
    title: 'Você decide',
    text: 'Situação da fazenda, pendências e valores em linguagem simples, no celular ou no computador.',
  },
] as const;

export function HowItWorks() {
  return (
    <section id="como-funciona" aria-label="Como funciona" className="scroll-mt-24 border-y border-[var(--olho-line)] bg-[var(--olho-paper-50)]">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 md:py-28">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[var(--olho-pine-700)]">Como funciona</p>
          <h2 className="mt-3 font-[family-name:var(--font-fraunces)] text-4xl leading-[1] tracking-[-0.035em] text-[var(--olho-pine-950)] sm:text-5xl">
            O OLHO organiza as informações da sua fazenda para você.
          </h2>
        </div>
        <ol className="mt-12 grid gap-4 md:grid-cols-3">
          {STEPS.map(({ Icon, title, text }, index) => (
            <li key={title} className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-100)] p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--olho-sage-200)] text-[var(--olho-pine-900)]">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span aria-hidden className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--olho-sage-500)]">
                  {index + 1}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[var(--olho-pine-900)]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[var(--olho-ink-600)]">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
