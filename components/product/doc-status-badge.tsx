import { jobStatusLabel, jobStatusVariant } from '@/lib/product/labels';

const VARIANT_STYLES = {
  ok: 'bg-[var(--olho-sage-200)]/40 text-[var(--olho-pine-900)]',
  warn: 'bg-amber-100 text-amber-900',
  bad: 'bg-red-100 text-red-900',
  neutral: 'bg-[var(--olho-paper-200)] text-[var(--olho-ink-600)]',
} as const;

export function DocStatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${VARIANT_STYLES[jobStatusVariant(status)]}`}>
      {jobStatusLabel(status)}
    </span>
  );
}
