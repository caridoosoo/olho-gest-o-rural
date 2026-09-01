'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { AuthService } from '@/lib/services/auth.service';
import {
  validateSignIn,
  validateSignUp,
  validatePasswordRecovery,
  validatePasswordReset,
} from '@/lib/validators/auth';

export interface AuthActionResult {
  success: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  redirectTo?: string;
}

function getSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  }
  if (process.env.URL) {
    return process.env.URL.replace(/\/$/, '');
  }
  return 'http://localhost:3000';
}

function mapSupabaseAuthError(error: Error | { message?: string; status?: number }): string {
  const msg = error.message || '';

  if (msg.includes('Invalid login credentials') || msg.includes('invalid_grant')) {
    return 'E-mail ou senha incorretos. Verifique suas credenciais.';
  }
  if (msg.includes('Email not confirmed')) {
    return 'E-mail ainda não confirmado. Verifique sua caixa de entrada ou spam.';
  }
  if (msg.includes('User already registered') || msg.includes('user_already_exists')) {
    return 'Este endereço de e-mail já está cadastrado no sistema.';
  }
  if (msg.includes('Password should be at least') || msg.includes('weak_password')) {
    return 'A senha fornecida não cumpre os requisitos mínimos de segurança (12 caracteres).';
  }
  if (msg.includes('Rate limit') || msg.includes('over_email_send_rate_limit')) {
    return 'Muitas tentativas em curto período. Aguarde alguns minutos antes de tentar novamente.';
  }
  if (msg.includes('Auth session missing') || msg.includes('token is expired')) {
    return 'O link de recuperação expirou ou é inválido. Solicite um novo link.';
  }

  return msg || 'Ocorreu um erro ao processar sua requisição. Tente novamente.';
}

/**
 * Server action for user authentication (Login).
 */
export async function signInAction(
  _prevState: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const nextParam = formData.get('next') as string;

  const validation = validateSignIn({ email, password });
  if (!validation.isValid || !validation.sanitizedData) {
    return {
      success: false,
      error: 'Preencha todos os campos obrigatórios corretamente.',
      fieldErrors: validation.errors,
    };
  }

  try {
    const supabase = await createClient();
    const authService = new AuthService(supabase);

    await authService.signIn({
      email: validation.sanitizedData.email,
      password: validation.sanitizedData.password,
    });
  } catch (err) {
    return {
      success: false,
      error: mapSupabaseAuthError(err as Error),
    };
  }

  const destination =
    nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
      ? nextParam
      : '/dashboard';

  redirect(destination);
}

/**
 * Server action for new producer registration (Cadastro).
 */
export async function signUpAction(
  _prevState: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const fullName = formData.get('fullName') as string;
  const cpfCnpj = formData.get('cpfCnpj') as string;
  const farmName = formData.get('farmName') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirmPassword') as string;
  const acceptTerms = formData.get('acceptTerms') === 'on' || formData.get('acceptTerms') === 'true';

  const validation = validateSignUp({
    fullName,
    cpfCnpj,
    farmName,
    email,
    password,
    confirmPassword,
    acceptTerms,
  });

  if (!validation.isValid || !validation.sanitizedData) {
    return {
      success: false,
      error: 'Por favor, corrija os erros destacados no formulário.',
      fieldErrors: validation.errors,
    };
  }

  let needsEmailConfirmation = false;

  try {
    const supabase = await createClient();
    const authService = new AuthService(supabase);

    const siteUrl = getSiteUrl();
    const redirectTo = `${siteUrl}/login?confirmed=true`;

    const data = await authService.signUp({
      fullName: validation.sanitizedData.fullName,
      cpfCnpj: validation.sanitizedData.cpfCnpj,
      farmName: validation.sanitizedData.farmName,
      email: validation.sanitizedData.email,
      password: validation.sanitizedData.password,
      redirectTo,
    });

    if (data.user && !data.session) {
      needsEmailConfirmation = true;
    }
  } catch (err) {
    return {
      success: false,
      error: mapSupabaseAuthError(err as Error),
    };
  }

  if (needsEmailConfirmation) {
    return {
      success: true,
      message:
        'Cadastro realizado com sucesso! Enviamos um link de confirmação para o seu e-mail. Por favor, valide sua conta antes de acessar o sistema.',
    };
  }

  redirect('/dashboard');
}

/**
 * Server action to request a password recovery email link.
 */
export async function requestPasswordResetAction(
  _prevState: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const email = formData.get('email') as string;

  const validation = validatePasswordRecovery({ email });
  if (!validation.isValid || !validation.sanitizedData) {
    return {
      success: false,
      error: 'Informe um endereço de e-mail válido.',
      fieldErrors: validation.errors,
    };
  }

  try {
    const supabase = await createClient();
    const authService = new AuthService(supabase);

    const siteUrl = getSiteUrl();
    const redirectTo = `${siteUrl}/redefinir-senha`;

    await authService.requestPasswordReset(validation.sanitizedData.email, redirectTo);
  } catch (err) {
    return {
      success: false,
      error: mapSupabaseAuthError(err as Error),
    };
  }

  return {
    success: true,
    message:
      'Se o e-mail informado estiver registrado em nossa base, você receberá um link seguro para redefinição da senha em instantes.',
  };
}

/**
 * Server action to submit a new password.
 */
export async function resetPasswordAction(
  _prevState: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  const validation = validatePasswordReset({ password, confirmPassword });
  if (!validation.isValid || !validation.sanitizedData) {
    return {
      success: false,
      error: 'A nova senha não atende aos critérios de segurança.',
      fieldErrors: validation.errors,
    };
  }

  try {
    const supabase = await createClient();
    const authService = new AuthService(supabase);

    await authService.resetPassword(validation.sanitizedData.password);
  } catch (err) {
    return {
      success: false,
      error: mapSupabaseAuthError(err as Error),
    };
  }

  redirect('/login?reset=success');
}

/**
 * Server action to sign out.
 */
export async function signOutAction(): Promise<void> {
  try {
    const supabase = await createClient();
    const authService = new AuthService(supabase);
    await authService.signOut();
  } catch {
    // Ignore sign-out errors and redirect to login
  }

  redirect('/login');
}
