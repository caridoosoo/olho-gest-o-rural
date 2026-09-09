import Link from 'next/link';
import { FileText } from 'lucide-react';
import { formatarData, formatarMoeda } from '@/lib/utils/formatters';
import { sourceLabel } from '@/lib/product/labels';
import { DocStatusBadge } from '@/components/product/doc-status-badge';
import type { RecentJob } from '@/lib/services/overview.service';
import type { FinancialEntry } from '@/types/finance.types';

export function RecentJobs({ jobs }: { jobs: RecentJob[] }) {
  if (jobs.length === 0) return null;
  return (
    <ul className="divide-y divide-[var(--olho-line)] rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)]">
      {jobs.map((job) => (
        <li key={job.id} className="flex items-center gap-3 px-4 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--olho-paper-200)] text-[var(--olho-ink-600)]">
            <FileText className="h-4 w-4" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-[var(--olho-ink-900)]">
              {job.originalFilename ?? sourceLabel(job.source)}
            </span>
            <span className="block text-xs text-[var(--olho-ink-600)]">
              {sourceLabel(job.source)} · {formatarData(job.receivedAt)}
            </span>
          </span>
          <DocStatusBadge status={job.status} />
        </li>
      ))}
    </ul>
  );
}

export function RecentEntries({ entries }: { entries: FinancialEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <ul className="divide-y divide-[var(--olho-line)] rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)]">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-center gap-3 px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-[var(--olho-ink-900)]">
              {entry.party_name ?? entry.description ?? 'Movimentação'}
            </span>
            <span className="block text-xs text-[var(--olho-ink-600)]">
              {entry.entry_type === 'revenue' ? 'Receita' : 'Despesa'}
              {entry.issue_date ? ` · ${formatarData(entry.issue_date)}` : ''}
            </span>
          </span>
          <span className={`text-sm font-semibold ${entry.entry_type === 'revenue' ? 'text-[var(--olho-pine-700)]' : 'text-[var(--olho-ink-900)]'}`}>
            {entry.entry_type === 'revenue' ? '+' : '−'}{formatarMoeda(entry.total_amount)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function MovementCta() {
  return (
    <Link
      href="/dashboard/lancar-nf"
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--olho-pine-700)] px-4 text-sm font-semibold text-white hover:bg-[var(--olho-pine-900)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--olho-pine-700)]"
    >
      <FileText className="h-4 w-4" aria-hidden />
      Enviar documento
    </Link>
  );
}
