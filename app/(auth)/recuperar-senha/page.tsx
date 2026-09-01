import type { Metadata } from 'next';
import { RecoveryForm } from '@/components/auth/recovery-form';

export const metadata: Metadata = {
  title: 'Recuperar Senha | OLHO Gestão Rural',
  description:
    'Solicite a redefinição segura de senha para sua conta no OLHO Gestão Rural.',
};

export default function RecuperarSenhaPage() {
  return (
    <div>
      <div className="mb-6 space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
          Recuperar acesso
        </h1>
        <p className="text-xs text-zinc-400 sm:text-sm">
          Enviaremos um link de autenticação segura para seu e-mail.
        </p>
      </div>

      <RecoveryForm />
    </div>
  );
}
