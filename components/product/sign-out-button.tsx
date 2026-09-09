'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { signOutAction } from '@/app/actions/auth.actions';

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void signOutAction();
      }}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] px-4 text-sm font-semibold text-[var(--olho-ink-900)] hover:bg-[var(--olho-paper-200)]/60 disabled:opacity-60"
    >
      <LogOut className="h-4 w-4" aria-hidden />
      {busy ? 'Saindo…' : 'Sair da conta'}
    </button>
  );
}
