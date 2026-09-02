import type { Metadata } from 'next';
import { SignUpForm } from '@/components/auth/signup-form';

export const metadata: Metadata = {
  title: 'Criar conta | OLHO Gestão Rural',
  description: 'Cadastre sua conta no OLHO Gestão Rural.',
};

export default function CadastroPage() {
  return (
    <div>
      <div className="mb-7 space-y-2">
        <p className="olho-kicker">Primeiro acesso</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--olho-ink-900)]">Cadastre sua conta</h1>
        <p className="text-sm leading-6 text-[var(--olho-ink-600)]">Comece pelo seu acesso. A fazenda e o contexto operacional entram em seguida.</p>
      </div>
      <SignUpForm />
    </div>
  );
}
