import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';

export function ErrorState({ title = 'Algo não saiu como esperado', text = 'Tente novamente em instantes.', retryHref }: { title?: string; text?: string; retryHref?: string }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] px-6 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-900">
        <AlertTriangle className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-4 font-semibold text-[var(--olho-ink-900)]">{title}</p>
      <p className="mt-1 max-w-sm text-sm leading-6 text-[var(--olho-ink-600)]">{text}</p>
      {retryHref && (
        <Link
          href={retryHref}
          className="mt-5 inline-flex min-h-11 items-center rounded-lg border border-[var(--olho-line)] bg-white px-4 text-sm font-semibold hover:bg-[var(--olho-paper-200)]"
        >
          Tentar de novo
        </Link>
      )}
    </div>
  );
}
