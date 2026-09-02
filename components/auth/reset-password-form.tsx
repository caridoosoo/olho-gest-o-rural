'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { Lock, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { resetPasswordAction, type AuthActionResult } from '@/app/actions/auth.actions';
import { PasswordStrengthMeter } from '@/components/auth/password-strength-meter';

export function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState<AuthActionResult | null, FormData>(
    resetPasswordAction,
    null
  );

  const [passwordValue, setPasswordValue] = useState('');
  const [confirmPasswordValue, setConfirmPasswordValue] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <div className="w-full">
      {/* Error Alert */}
      {state?.error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-lg border border-[var(--olho-clay-600)]/30 bg-[var(--olho-clay-600)]/10 p-4 text-sm text-[var(--olho-clay-600)]"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-[var(--olho-clay-600)]" />
          <div className="text-xs sm:text-sm">{state.error}</div>
        </div>
      )}

      <p className="mb-5 text-xs text-[var(--olho-ink-600)] sm:text-sm">
        Defina uma nova senha de alta segurança para acessar o sistema OLHO Gestão Rural.
      </p>

      <form action={formAction} className="space-y-4">
        {/* Nova Senha */}
        <div className="space-y-1.5">
          <label
            htmlFor="password"
            className="block text-xs font-medium text-[var(--olho-ink-600)] sm:text-sm"
          >
            Nova senha (mínimo 12 caracteres)
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--olho-ink-600)]">
              <Lock className="h-4 w-4" />
            </div>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={passwordValue}
              onChange={(e) => setPasswordValue(e.target.value)}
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
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <PasswordStrengthMeter password={passwordValue} />

          {state?.fieldErrors?.password && (
            <p className="text-xs text-[var(--olho-clay-600)]">{state.fieldErrors.password}</p>
          )}
        </div>

        {/* Confirmar Nova Senha */}
        <div className="space-y-1.5">
          <label
            htmlFor="confirmPassword"
            className="block text-xs font-medium text-[var(--olho-ink-600)] sm:text-sm"
          >
            Confirmar nova senha
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--olho-ink-600)]">
              <Lock className="h-4 w-4" />
            </div>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirmPasswordValue}
              onChange={(e) => setConfirmPasswordValue(e.target.value)}
              aria-invalid={
                !!state?.fieldErrors?.confirmPassword ||
                (confirmPasswordValue !== '' && passwordValue !== confirmPasswordValue)
              }
              placeholder="••••••••••••"
              className={`w-full rounded-lg border bg-[var(--olho-paper-50)] py-2.5 pl-10 pr-10 text-sm text-[var(--olho-ink-900)] placeholder-[var(--olho-ink-600)] transition-colors focus:outline-none focus:ring-2 ${
                state?.fieldErrors?.confirmPassword ||
                (confirmPasswordValue && passwordValue !== confirmPasswordValue)
                  ? 'border-[var(--olho-clay-600)]/60 focus:border-[var(--olho-clay-600)] focus:ring-[var(--olho-clay-600)]/30'
                  : 'border-[var(--olho-line)] focus:border-[var(--olho-pine-700)] focus:ring-[var(--olho-pine-700)]/30'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[var(--olho-ink-600)] transition-colors hover:text-[var(--olho-ink-900)] focus:outline-none"
              aria-label={showConfirmPassword ? 'Ocultar senha' : 'Exibir senha'}
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {state?.fieldErrors?.confirmPassword && (
            <p className="text-xs text-[var(--olho-clay-600)]">{state.fieldErrors.confirmPassword}</p>
          )}
          {confirmPasswordValue && passwordValue !== confirmPasswordValue && (
            <p className="text-xs text-[var(--olho-clay-600)]">As senhas não coincidem.</p>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isPending}
          className="relative mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--olho-pine-700)] px-4 py-3 text-sm font-semibold text-white shadow-[var(--shadow-sm)] transition-all duration-200 hover:bg-[var(--olho-pine-600)] focus:outline-none focus:ring-2 focus:ring-[var(--olho-pine-700)]/50 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              <span>Redefinindo senha...</span>
            </>
          ) : (
            <span>Redefinir e entrar</span>
          )}
        </button>
      </form>

      {/* Back to Login */}
      <div className="mt-6 text-center text-xs text-[var(--olho-ink-600)]">
        Lembrou da senha antiga?{' '}
        <Link
          href="/login"
          className="font-medium text-[var(--olho-pine-700)] transition-colors hover:text-[var(--olho-pine-600)] hover:underline"
        >
          Voltar para o login
        </Link>
      </div>
    </div>
  );
}
