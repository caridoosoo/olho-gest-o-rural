import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';

export const metadata: Metadata = {
  title: 'Redefinir Senha | OLHO Gestão Rural',
  description:
    'Crie uma nova senha de alta segurança para acessar o OLHO Gestão Rural.',
};

export default function RedefinirSenhaPage() {
  return (
    <div>
      <div className="mb-6 space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
          Redefinir senha
        </h1>
        <p className="text-xs text-zinc-400 sm:text-sm">
          Crie uma nova senha cumprindo os requisitos de segurança.
        </p>
      </div>

      <ResetPasswordForm />
    </div>
  );
}
