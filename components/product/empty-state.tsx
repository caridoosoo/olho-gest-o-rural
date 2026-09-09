import Link from 'next/link';
import { FileText } from 'lucide-react';

export function EmptyState({ title, text, actionHref, actionLabel }: { title: string; text: string; actionHref?: string; actionLabel?: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[var(--olho-line)] bg-[var(--olho-paper-50)] px-6 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--olho-paper-200)] text-[var(--olho-ink-600)]">
        <FileText className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-4 font-semibold text-[var(--olho-ink-900)]">{title}</p>
      <p className="mt-1 max-w-sm text-sm leading-6 text-[var(--olho-ink-600)]">{text}</p>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-[var(--olho-pine-700)] px-4 text-sm font-semibold text-white hover:bg-[var(--olho-pine-900)]"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
