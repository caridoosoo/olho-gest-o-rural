'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { requestPasswordResetAction, type AuthActionResult } from '@/app/actions/auth.actions';

export function RecoveryForm() {
  const [state, formAction, isPending] = useActionState<AuthActionResult | null, FormData>(
    requestPasswordResetAction,
    null
  );

  if (state?.success && state.message) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-6 text-center backdrop-blur-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-semibold text-zinc-100">Instruções enviadas!</h3>
        <p className="mt-2 text-sm text-zinc-300 leading-relaxed">{state.message}</p>
        <div className="mt-6">
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar ao login</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Error Alert */}
      {state?.error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-lg border border-rose-500/30 bg-rose-950/40 p-4 text-sm text-rose-300"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />
          <div className="text-xs sm:text-sm">{state.error}</div>
        </div>
      )}

      <p className="mb-5 text-xs text-zinc-400 sm:text-sm">
        Informe o endereço de e-mail associado à sua fazenda. Nós enviaremos um link criptografado
        para você redefinir sua senha com segurança.
      </p>

      <form action={formAction} className="space-y-4">
        {/* E-mail */}
        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-xs font-medium text-zinc-300 sm:text-sm"
          >
            E-mail de cadastro
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
              <Mail className="h-4 w-4" />
            </div>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              aria-invalid={!!state?.fieldErrors?.email}
              placeholder="produtor@fazenda.com.br"
              className={`w-full rounded-lg border bg-zinc-950/60 py-2.5 pl-10 pr-3.5 text-sm text-zinc-100 placeholder-zinc-500 backdrop-blur-md transition-colors focus:outline-none focus:ring-2 ${
                state?.fieldErrors?.email
                  ? 'border-rose-500/60 focus:border-rose-500 focus:ring-rose-500/30'
                  : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/30'
              }`}
            />
          </div>
          {state?.fieldErrors?.email && (
            <p className="text-xs text-rose-400">{state.fieldErrors.email}</p>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isPending}
          className="relative mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-900/30 transition-all duration-200 hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              <span>Enviando link...</span>
            </>
          ) : (
            <span>Enviar link de recuperação</span>
          )}
        </button>
      </form>

      {/* Back Link */}
      <div className="mt-6 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Voltar para o login</span>
        </Link>
      </div>
    </div>
  );
}
