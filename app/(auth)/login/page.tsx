import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/login-form';

export const metadata: Metadata = {
  title: 'Entrar no Sistema | OLHO Gestão Rural',
  description:
    'Acesse sua conta no OLHO Gestão Rural para gerenciar suas fazendas, rebanho e finanças.',
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    confirmed?: string;
    reset?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolvedParams = await searchParams;
  const nextDestination = resolvedParams.next || '/dashboard';
  const confirmedNotice = resolvedParams.confirmed === 'true';
  const resetSuccessNotice = resolvedParams.reset === 'success';

  return (
    <div>
      <div className="mb-6 space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
          Acessar o sistema
        </h1>
        <p className="text-xs text-zinc-400 sm:text-sm">
          Entre com suas credenciais de produtor rural.
        </p>
      </div>

      <LoginForm
        nextDestination={nextDestination}
        confirmedNotice={confirmedNotice}
        resetSuccessNotice={resetSuccessNotice}
      />
    </div>
  );
}
