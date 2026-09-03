import Link from 'next/link';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, CheckCircle2, CircleAlert, FileText, Info, Wifi } from 'lucide-react';

type SignalTone = 'healthy' | 'attention' | 'risk' | 'context';

const toneClass: Record<SignalTone, string> = {
  healthy: 'border-[var(--olho-sage-500)] bg-[var(--olho-sage-200)] text-[var(--olho-pine-900)]',
  attention: 'border-[var(--olho-amber-500)] bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)]',
  risk: 'border-[var(--olho-clay-600)] bg-[var(--olho-clay-600)]/10 text-[var(--olho-clay-600)]',
  context: 'border-[var(--olho-sky-600)] bg-[var(--olho-sky-600)]/10 text-[var(--olho-sky-600)]',
};

export function PulseHeader({
  eyebrow,
  title,
  context,
  action,
}: {
  eyebrow: string;
  title: string;
  context: string;
  action?: { href: string; label: string; icon?: LucideIcon };
}) {
  const ActionIcon = action?.icon ?? ArrowRight;
  return (
    <header className="flex flex-col justify-between gap-5 border-b border-[var(--olho-line)] pb-6 sm:flex-row sm:items-end">
      <div className="max-w-3xl">
        <p className="olho-kicker">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-[var(--olho-ink-900)] sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--olho-ink-600)]">{context}</p>
      </div>
      {action && (
        <Link href={action.href} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--olho-pine-700)] px-4 text-sm font-semibold text-white shadow-[var(--shadow-xs)] transition hover:bg-[var(--olho-pine-600)] focus-visible:outline-none">
          <ActionIcon className="h-4 w-4" aria-hidden="true" />
          {action.label}
        </Link>
      )}
    </header>
  );
}

export function SignalTile({ label, value, detail, tone = 'context', icon: Icon, href }: { label: string; value: ReactNode; detail: string; tone?: SignalTone; icon: LucideIcon; href?: string }) {
  const body = (
    <div className="min-h-[152px] border-l-2 border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-5 transition hover:border-l-[var(--olho-pine-700)] hover:bg-white">
      <div className="flex items-start justify-between gap-4">
        <p className="olho-kicker">{label}</p>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg border ${toneClass[tone]}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
      </div>
      <p className="olho-data mt-5 text-2xl font-semibold tracking-[-0.05em] text-[var(--olho-ink-900)]">{value}</p>
      <p className="mt-2 text-xs leading-5 text-[var(--olho-ink-600)]">{detail}</p>
    </div>
  );
  return href ? <Link href={href} className="block rounded-xl focus-visible:outline-none">{body}</Link> : <div className="rounded-xl">{body}</div>;
}

export function DecisionStrip({ title, cause, impact, actionLabel, actionHref, tone = 'attention' }: { title: string; cause: string; impact: string; actionLabel: string; actionHref: string; tone?: Exclude<SignalTone, 'context'> }) {
  const Icon = tone === 'risk' ? CircleAlert : tone === 'healthy' ? CheckCircle2 : Info;
  return (
    <section className={`grid gap-4 rounded-2xl border p-4 sm:grid-cols-[auto,1.15fr,1fr,auto] sm:items-center ${toneClass[tone]}`} aria-label="Decisão recomendada">
      <Icon className="h-5 w-5" aria-hidden="true" />
      <div><p className="text-sm font-semibold">{title}</p><p className="mt-1 text-xs leading-5 opacity-80">{cause}</p></div>
      <p className="border-l border-current/20 pl-4 text-xs leading-5"><strong className="font-semibold">Impacto:</strong> {impact}</p>
      <Link href={actionHref} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-white/75 px-3 text-xs font-semibold text-current transition hover:bg-white">{actionLabel}<ArrowRight className="h-3.5 w-3.5" /></Link>
    </section>
  );
}

export function HorizonTimeline({ children, label = 'Linha de horizonte' }: { children: ReactNode; label?: string }) {
  return <section aria-label={label} className="olho-horizon grid gap-3 py-4 sm:grid-cols-3 sm:gap-4">{children}</section>;
}

export function HorizonPoint({ label, children, active = false }: { label: string; children: ReactNode; active?: boolean }) {
  return <div className="relative pt-5"><span className={`absolute left-0 top-[5px] h-4 w-4 rounded-full border-4 border-[var(--olho-paper-50)] ${active ? 'bg-[var(--olho-pine-700)]' : 'bg-[var(--olho-sage-500)]'}`} /><p className="olho-kicker">{label}</p><p className="mt-1 text-xs leading-5 text-[var(--olho-ink-600)]">{children}</p></div>;
}

export function EvidencePanel({ source, timestamp, children, href }: { source: string; timestamp?: string; children: ReactNode; href?: string }) {
  const content = <><div className="flex items-center gap-2"><FileText className="h-4 w-4 text-[var(--olho-sky-600)]" /><p className="olho-kicker">Evidência</p></div><p className="mt-3 text-sm font-semibold text-[var(--olho-ink-900)]">{children}</p><p className="mt-2 olho-data text-[11px] text-[var(--olho-ink-600)]">Fonte: {source}{timestamp ? ` · ${timestamp}` : ''}</p></>;
  return href ? <Link href={href} className="block rounded-xl border border-[var(--olho-line)] bg-[var(--olho-mist)] p-4 transition hover:border-[var(--olho-sky-600)]">{content}</Link> : <aside className="rounded-xl border border-[var(--olho-line)] bg-[var(--olho-mist)] p-4">{content}</aside>;
}

export function CopilotAnswer({ answer, confidence, sources, action }: { answer: string; confidence: 'high' | 'medium' | 'insufficient_data'; sources: string[]; action?: { href: string; label: string } }) {
  const labels = { high: 'Alta confiança', medium: 'Confiança moderada', insufficient_data: 'Dados insuficientes' };
  return <aside className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-5"><div className="flex items-center justify-between gap-3"><p className="olho-kicker">Leitura do Copilot</p><span className="inline-flex items-center gap-1 text-xs text-[var(--olho-ink-600)]"><Wifi className="h-3.5 w-3.5" />{labels[confidence]}</span></div><p className="mt-3 text-sm leading-6 text-[var(--olho-ink-900)]">{answer}</p><p className="mt-3 text-xs text-[var(--olho-ink-600)]">Fontes internas: {sources.join(', ') || 'Nenhuma fonte disponível'}</p>{action && <Link className="mt-4 inline-flex text-xs font-semibold text-[var(--olho-pine-700)] hover:underline" href={action.href}>{action.label} <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>}</aside>;
}

export function QuietEmptyState({ title, description, action }: { title: string; description: string; action?: { href?: string; label: string; onClick?: () => void } }) {
  return <div className="rounded-2xl border border-dashed border-[var(--olho-line)] bg-[var(--olho-paper-50)] px-6 py-12 text-center"><p className="text-sm font-semibold text-[var(--olho-ink-900)]">{title}</p><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--olho-ink-600)]">{description}</p>{action && (
    action.onClick ? (
      <button onClick={action.onClick} className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-[var(--olho-pine-700)] px-3 text-xs font-semibold text-white hover:bg-[var(--olho-pine-600)]">{action.label}</button>
    ) : action.href ? (
      <Link href={action.href} className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-[var(--olho-pine-700)] px-3 text-xs font-semibold text-white hover:bg-[var(--olho-pine-600)]">{action.label}</Link>
    ) : null
  )}</div>;
}

/** Shared vocabulary aliases used by module briefs and future screens. */
export const FieldLedger = ({ children }: { children: ReactNode }) => <div className="olho-surface overflow-hidden">{children}</div>;
export const FarmContextSwitcher = ({ children }: { children: ReactNode }) => <div className="rounded-xl border border-white/10 bg-white/5">{children}</div>;
