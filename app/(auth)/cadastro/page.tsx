import type { Metadata } from 'next';
import { SignUpForm } from '@/components/auth/signup-form';

export const metadata: Metadata = {
  title: 'Criar Conta de Produtor | OLHO Gestão Rural',
  description:
    'Cadastre sua fazenda no OLHO Gestão Rural. Teste grátis por 14 dias sem necessidade de cartão de crédito.',
};

export default function CadastroPage() {
  return (
    <div>
      <div className="mb-6 space-y-1">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
          <span>Teste grátis de 14 dias</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl pt-1">
          Cadastre sua fazenda
        </h1>
        <p className="text-xs text-zinc-400 sm:text-sm">
          Comece a gerenciar seu agronegócio com inteligência e controle total.
        </p>
      </div>

      <SignUpForm />
    </div>
  );
}
