import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { AuthService } from '@/lib/services/auth.service';
import { ProfileForm } from '@/components/dashboard/profile/profile-form';
import { User } from 'lucide-react';

export const metadata = {
  title: 'Meu perfil e segurança | OLHO Gestão Rural',
  description: 'Informações cadastrais, segurança da conta e gerenciamento de credenciais.',
};

export default async function PerfilPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/dashboard/perfil');
  }

  const authService = new AuthService(supabase);
  const profile = await authService.getCurrentProfile();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <User className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-2xl">
              Meu perfil e segurança
            </h1>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Gerencie seus dados de identificação, telefone e configurações de segurança de acesso.
          </p>
        </div>
      </div>

      <ProfileForm userEmail={user.email || ''} profile={profile} />
    </div>
  );
}
