import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/login-form';

export const metadata: Metadata = {
  title: 'Entrar | OLHO Gestão Rural',
  description: 'Acesse sua conta no OLHO Gestão Rural.',
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; confirmed?: string; reset?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  return (
    <div>
      <div className="mb-7 space-y-2">
        <p className="olho-kicker">Acesso à operação</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--olho-ink-900)]">Entrar no OLHO</h1>
        <p className="text-sm leading-6 text-[var(--olho-ink-600)]">Use suas credenciais para continuar no contexto da fazenda.</p>
      </div>
      <LoginForm nextDestination={params.next || '/dashboard'} confirmedNotice={params.confirmed === 'true'} resetSuccessNotice={params.reset === 'success'} />
    </div>
  );
}
