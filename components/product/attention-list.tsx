import Link from 'next/link';
import { AlertTriangle, ChevronRight, FileText, XCircle } from 'lucide-react';
import type { PendingAction } from '@/lib/services/overview.service';

const ICONS = { review: FileText, expiring_document: AlertTriangle, failed: XCircle } as const;

export function AttentionList({ items }: { items: PendingAction[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] p-5">
        <p className="font-semibold text-[var(--olho-pine-900)]">Tudo em dia por aqui.</p>
        <p className="mt-1 text-sm text-[var(--olho-ink-600)]">Quando algo precisar de você, aparece nesta área.</p>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-[var(--olho-line)] rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)]">
      {items.map((item, index) => {
        const Icon = ICONS[item.kind];
        return (
          <li key={`${item.kind}-${index}`}>
            <Link href={item.href} className="flex min-h-[64px] items-center gap-3 px-4 py-3 hover:bg-[var(--olho-paper-200)]/60">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-900">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[var(--olho-ink-900)]">{item.title}</span>
                <span className="block truncate text-xs text-[var(--olho-ink-600)]">{item.detail}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--olho-ink-600)]" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
