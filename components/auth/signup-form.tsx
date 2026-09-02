'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import {
  User,
  FileText,
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { signUpAction, type AuthActionResult } from '@/app/actions/auth.actions';
import { PasswordStrengthMeter } from '@/components/auth/password-strength-meter';
import { mascararDoc } from '@/lib/utils/parsers';
import { validarDocumento } from '@/lib/utils/validators';

export function SignUpForm() {
  const [state, formAction, isPending] = useActionState<AuthActionResult | null, FormData>(
    signUpAction,
    null
  );

  const [docValue, setDocValue] = useState('');
  const [passwordValue, setPasswordValue] = useState('');
  const [confirmPasswordValue, setConfirmPasswordValue] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const isDocValid = docValue.length >= 11 ? validarDocumento(docValue) : true;

  if (state?.success && state.message) {
    return (
      <div className="rounded-xl border border-[var(--olho-sage-500)]/30 bg-[var(--olho-pine-900)]/40 p-6 text-center backdrop-blur-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--olho-sage-200)] text-[var(--olho-pine-700)]">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-semibold text-[var(--olho-ink-900)]">Verifique seu e-mail</h3>
        <p className="mt-2 text-sm text-[var(--olho-ink-600)] leading-relaxed">{state.message}</p>
        <div className="mt-6">
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-lg bg-[var(--olho-pine-700)] px-5 py-2.5 text-sm font-semibold text-white shadow-[var(--shadow-sm)] transition-colors hover:bg-[var(--olho-pine-600)]"
          >
            Ir para a tela de login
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
          className="mb-5 flex items-start gap-3 rounded-lg border border-[var(--olho-clay-600)]/30 bg-[var(--olho-clay-600)]/10 p-4 text-sm text-[var(--olho-clay-600)]"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-[var(--olho-clay-600)]" />
          <div className="text-xs sm:text-sm">{state.error}</div>
        </div>
      )}

      <form action={formAction} className="space-y-4">
        {/* Nome Completo */}
        <div className="space-y-1.5">
          <label
            htmlFor="fullName"
            className="block text-xs font-medium text-[var(--olho-ink-600)] sm:text-sm"
          >
            Nome completo
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--olho-ink-600)]">
              <User className="h-4 w-4" />
            </div>
            <input
              id="fullName"
              name="fullName"
              type="text"
              required
              aria-invalid={!!state?.fieldErrors?.fullName}
              placeholder="João da Silva"
              className={`w-full rounded-lg border bg-[var(--olho-paper-50)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--olho-ink-900)] placeholder-[var(--olho-ink-600)] transition-colors focus:outline-none focus:ring-2 ${
                state?.fieldErrors?.fullName
                  ? 'border-[var(--olho-clay-600)]/60 focus:border-[var(--olho-clay-600)] focus:ring-[var(--olho-clay-600)]/30'
                  : 'border-[var(--olho-line)] focus:border-[var(--olho-pine-700)] focus:ring-[var(--olho-pine-700)]/30'
              }`}
            />
          </div>
          {state?.fieldErrors?.fullName && (
            <p className="text-xs text-[var(--olho-clay-600)]">{state.fieldErrors.fullName}</p>
          )}
        </div>

        {/* CPF ou CNPJ */}
        <div className="space-y-1.5">
          <label
            htmlFor="cpfCnpj"
            className="block text-xs font-medium text-[var(--olho-ink-600)] sm:text-sm"
          >
            CPF ou CNPJ do produtor
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--olho-ink-600)]">
              <FileText className="h-4 w-4" />
            </div>
            <input
              id="cpfCnpj"
              name="cpfCnpj"
              type="text"
              required
              value={docValue}
              onChange={(e) => setDocValue(mascararDoc(e.target.value))}
              aria-invalid={!!state?.fieldErrors?.cpfCnpj || (!isDocValid && docValue.length >= 11)}
              placeholder="000.000.000-00 ou 00.000.000/0001-00"
              maxLength={18}
              className={`w-full rounded-lg border bg-[var(--olho-paper-50)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--olho-ink-900)] placeholder-[var(--olho-ink-600)] transition-colors focus:outline-none focus:ring-2 ${
                state?.fieldErrors?.cpfCnpj || (!isDocValid && docValue.length >= 11)
                  ? 'border-[var(--olho-clay-600)]/60 focus:border-[var(--olho-clay-600)] focus:ring-[var(--olho-clay-600)]/30'
                  : 'border-[var(--olho-line)] focus:border-[var(--olho-pine-700)] focus:ring-[var(--olho-pine-700)]/30'
              }`}
            />
          </div>
          {state?.fieldErrors?.cpfCnpj && (
            <p className="text-xs text-[var(--olho-clay-600)]">{state.fieldErrors.cpfCnpj}</p>
          )}
          {!isDocValid && docValue.length >= 11 && !state?.fieldErrors?.cpfCnpj && (
            <p className="text-xs text-[var(--olho-clay-600)]">Dígito verificador inválido (Módulo 11).</p>
          )}
        </div>

        {/* Nome da Fazenda */}
        <div className="space-y-1.5">
          <label
            htmlFor="farmName"
            className="block text-xs font-medium text-[var(--olho-ink-600)] sm:text-sm"
          >
            Nome da fazenda principal
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--olho-ink-600)]">
              <Building2 className="h-4 w-4" />
            </div>
            <input
              id="farmName"
              name="farmName"
              type="text"
              required
              aria-invalid={!!state?.fieldErrors?.farmName}
              placeholder="Fazenda Santa Fé"
              className={`w-full rounded-lg border bg-[var(--olho-paper-50)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--olho-ink-900)] placeholder-[var(--olho-ink-600)] transition-colors focus:outline-none focus:ring-2 ${
                state?.fieldErrors?.farmName
                  ? 'border-[var(--olho-clay-600)]/60 focus:border-[var(--olho-clay-600)] focus:ring-[var(--olho-clay-600)]/30'
                  : 'border-[var(--olho-line)] focus:border-[var(--olho-pine-700)] focus:ring-[var(--olho-pine-700)]/30'
              }`}
            />
          </div>
          {state?.fieldErrors?.farmName && (
            <p className="text-xs text-[var(--olho-clay-600)]">{state.fieldErrors.farmName}</p>
          )}
        </div>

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
              placeholder="produtor@fazenda.com.br"
              className={`w-full rounded-lg border bg-[var(--olho-paper-50)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--olho-ink-900)] placeholder-[var(--olho-ink-600)] transition-colors focus:outline-none focus:ring-2 ${
                state?.fieldErrors?.email
                  ? 'border-[var(--olho-clay-600)]/60 focus:border-[var(--olho-clay-600)] focus:ring-[var(--olho-clay-600)]/30'
                  : 'border-[var(--olho-line)] focus:border-[var(--olho-pine-700)] focus:ring-[var(--olho-pine-700)]/30'
              }`}
            />
          </div>
          {state?.fieldErrors?.email ? (
            <p className="text-xs text-[var(--olho-clay-600)]">{state.fieldErrors.email}</p>
          ) : (
            <p className="text-xs text-[var(--olho-ink-600)]">Um link de verificação será enviado para este e-mail.</p>
          )}
        </div>

        {/* Senha */}
        <div className="space-y-1.5">
          <label
            htmlFor="password"
            className="block text-xs font-medium text-[var(--olho-ink-600)] sm:text-sm"
          >
            Senha (mínimo 12 caracteres)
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

        {/* Confirmar Senha */}
        <div className="space-y-1.5">
          <label
            htmlFor="confirmPassword"
            className="block text-xs font-medium text-[var(--olho-ink-600)] sm:text-sm"
          >
            Confirmar senha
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

        {/* Termos de Uso */}
        <div className="pt-2">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              name="acceptTerms"
              required
              aria-invalid={!!state?.fieldErrors?.acceptTerms}
              className="mt-0.5 h-4 w-4 rounded border-[var(--olho-line)] bg-[var(--olho-paper-50)] text-[var(--olho-pine-700)] focus:ring-[var(--olho-pine-700)] focus:ring-offset-[var(--olho-paper-50)]"
            />
            <span className="text-xs text-[var(--olho-ink-600)] leading-tight">
              Declaro que concordo com os Termos de Serviço e Política de Privacidade do OLHO Gestão
              Rural.
            </span>
          </label>
          {state?.fieldErrors?.acceptTerms && (
            <p className="mt-1 text-xs text-[var(--olho-clay-600)]">{state.fieldErrors.acceptTerms}</p>
          )}
        </div>

        {/* Botão de Envio */}
        <button
          type="submit"
          disabled={isPending}
          className="relative mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--olho-pine-700)] px-4 py-3 text-sm font-semibold text-white shadow-[var(--shadow-sm)] transition-all duration-200 hover:bg-[var(--olho-pine-600)] focus:outline-none focus:ring-2 focus:ring-[var(--olho-pine-700)]/50 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              <span>Criando conta de produtor...</span>
            </>
          ) : (
            <span>Criar conta de produtor</span>
          )}
        </button>
      </form>

      {/* Login Link */}
      <div className="mt-6 text-center text-xs text-[var(--olho-ink-600)]">
        Já possui uma conta ativa?{' '}
        <Link
          href="/login"
          className="font-medium text-[var(--olho-pine-700)] transition-colors hover:text-[var(--olho-pine-600)] hover:underline"
        >
          Faça login no sistema
        </Link>
      </div>
    </div>
  );
}
