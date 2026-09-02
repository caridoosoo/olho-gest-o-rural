import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';

export const metadata: Metadata = {
  title: 'Redefinir senha | OLHO Gestão Rural',
  description: 'Crie uma nova senha segura para acessar o OLHO Gestão Rural.',
};

export default function RedefinirSenhaPage() {
  return (
    <div>
      <div className="mb-7 space-y-2">
        <p className="olho-kicker">Acesso e segurança</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--olho-ink-900)]">Redefinir senha</h1>
        <p className="text-sm leading-6 text-[var(--olho-ink-600)]">Crie uma nova senha cumprindo os requisitos de segurança.</p>
      </div>
      <ResetPasswordForm />
    </div>
  );
}
