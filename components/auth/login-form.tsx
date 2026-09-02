'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { signInAction, type AuthActionResult } from '@/app/actions/auth.actions';

interface LoginFormProps {
  nextDestination?: string;
  confirmedNotice?: boolean;
  resetSuccessNotice?: boolean;
}

export function LoginForm({
  nextDestination = '/dashboard',
  confirmedNotice = false,
  resetSuccessNotice = false,
}: LoginFormProps) {
  const [state, formAction, isPending] = useActionState<AuthActionResult | null, FormData>(
    signInAction,
    null
  );

  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="w-full">
      {/* Notices */}
      {confirmedNotice && (
        <div className="mb-5 rounded-lg border border-[var(--olho-sage-500)]/30 bg-[var(--olho-pine-900)]/40 p-4 text-sm text-[var(--olho-sage-200)]">
          <p className="font-medium">E-mail confirmado com sucesso!</p>
          <p className="text-xs text-[var(--olho-sage-200)]/80">
            Você já pode acessar sua conta inserindo suas credenciais abaixo.
          </p>
        </div>
      )}

      {resetSuccessNotice && (
        <div className="mb-5 rounded-lg border border-[var(--olho-sage-500)]/30 bg-[var(--olho-pine-900)]/40 p-4 text-sm text-[var(--olho-sage-200)]">
          <p className="font-medium">Senha redefinida com sucesso!</p>
          <p className="text-xs text-[var(--olho-sage-200)]/80">
            Utilize sua nova senha para entrar no sistema.
          </p>
        </div>
      )}

      {/* Action Error Alert */}
      {state?.error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-lg border border-[var(--olho-clay-600)]/30 bg-[var(--olho-clay-600)]/10 p-4 text-sm text-[var(--olho-clay-600)]"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-[var(--olho-clay-600)]" />
          <div className="text-xs sm:text-sm">{state.error}</div>
        </div>
      )}

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="next" value={nextDestination} />

        {/* E-mail */}
        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-xs font-medium text-[var(--olho-ink-600)] sm:text-sm"
          >
            E-mail de acesso
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--olho-ink-600)]">
              <Mail className="h-4 w-4" />
            </div>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              aria-invalid={!!state?.fieldErrors?.email}
              placeholder="seu.email@fazenda.com.br"
              className={`w-full rounded-lg border bg-[var(--olho-paper-50)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--olho-ink-900)] placeholder-[var(--olho-ink-600)] transition-colors focus:outline-none focus:ring-2 ${
                state?.fieldErrors?.email
                  ? 'border-[var(--olho-clay-600)]/60 focus:border-[var(--olho-clay-600)] focus:ring-[var(--olho-clay-600)]/30'
                  : 'border-[var(--olho-line)] focus:border-[var(--olho-pine-700)] focus:ring-[var(--olho-pine-700)]/30'
              }`}
            />
          </div>
          {state?.fieldErrors?.email && (
            <p className="text-xs text-[var(--olho-clay-600)]">{state.fieldErrors.email}</p>
          )}
        </div>

        {/* Senha */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-xs font-medium text-[var(--olho-ink-600)] sm:text-sm"
            >
              Senha
            </label>
            <Link
              href="/recuperar-senha"
              className="text-xs text-[var(--olho-pine-700)] transition-colors hover:text-[var(--olho-pine-600)] hover:underline"
            >
              Esqueceu a senha?
            </Link>
          </div>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--olho-ink-600)]">
              <Lock className="h-4 w-4" />
            </div>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              aria-invalid={!!state?.fieldErrors?.password}
              placeholder="••••••••••••"
              className={`w-full rounded-lg border bg-[var(--olho-paper-50)] py-2.5 pl-10 pr-10 text-sm text-[var(--olho-ink-900)] placeholder-[var(--olho-ink-600)] transition-colors focus:outline-none focus:ring-2 ${
                state?.fieldErrors?.password
                  ? 'border-[var(--olho-clay-600)]/60 focus:border-[var(--olho-clay-600)] focus:ring-[var(--olho-clay-600)]/30'
                  : 'border-[var(--olho-line)] focus:border-[var(--olho-pine-700)] focus:ring-[var(--olho-pine-700)]/30'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[var(--olho-ink-600)] transition-colors hover:text-[var(--olho-ink-900)] focus:outline-none"
              aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {state?.fieldErrors?.password && (
            <p className="text-xs text-[var(--olho-clay-600)]">{state.fieldErrors.password}</p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isPending}
          className="relative mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--olho-pine-700)] px-4 py-3 text-sm font-semibold text-white shadow-[var(--shadow-sm)] transition-all duration-200 hover:bg-[var(--olho-pine-600)] focus:outline-none focus:ring-2 focus:ring-[var(--olho-pine-700)]/50 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              <span>Autenticando...</span>
            </>
          ) : (
            <span>Acessar o sistema</span>
          )}
        </button>
      </form>

      {/* Footer Registration Link */}
      <div className="mt-6 text-center text-xs text-[var(--olho-ink-600)]">
        Não possui uma conta?{' '}
        <Link
          href="/cadastro"
          className="font-medium text-[var(--olho-pine-700)] transition-colors hover:text-[var(--olho-pine-600)] hover:underline"
        >
          Cadastre sua fazenda gratuitamente
        </Link>
      </div>
    </div>
  );
}
