import type { Metadata } from 'next';
import { RecoveryForm } from '@/components/auth/recovery-form';

export const metadata: Metadata = {
  title: 'Recuperar senha | OLHO Gestão Rural',
  description: 'Solicite a redefinição segura de senha para sua conta no OLHO Gestão Rural.',
};

export default function RecuperarSenhaPage() {
  return (
    <div>
      <div className="mb-7 space-y-2">
        <p className="olho-kicker">Acesso e segurança</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--olho-ink-900)]">Recuperar acesso</h1>
        <p className="text-sm leading-6 text-[var(--olho-ink-600)]">Enviaremos um link seguro para o e-mail da sua conta.</p>
      </div>
      <RecoveryForm />
    </div>
  );
}
